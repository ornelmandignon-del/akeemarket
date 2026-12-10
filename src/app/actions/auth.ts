"use server";

import crypto from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { createSession, destroySession, hashPassword, rateLimit, verifyPassword, getSession, audit } from "@/lib/auth";
import { slugify } from "@/lib/utils";
import { sendPasswordResetEmail, sendVerificationEmail } from "@/lib/mail";

function fail(path: string, error: string): never {
  redirect(`${path}?error=${encodeURIComponent(error)}`);
}

export async function loginAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "");
  if (!rateLimit(`login:${email}`, 10, 60_000)) fail("/login", "Trop de tentatives. Réessayez dans une minute.");
  if (!email || !password) fail("/login", "Email et mot de passe requis.");

  const user = await prisma.user.findUnique({ where: { email }, include: { vendor: true } });
  if (!user || !(await verifyPassword(password, user.password))) fail("/login", "Email ou mot de passe incorrect.");
  if (user.status !== "ACTIVE") fail("/login", "Ce compte est suspendu. Contactez le support.");

  await createSession(user.id);
  await audit("LOGIN", "User", user.id, user.id);
  revalidatePath("/", "layout");

  const fallback = user.role === "ADMIN" ? "/admin" : user.role === "VENDEUR" ? "/vendor" : "/account";
  redirect(next && next.startsWith("/") ? next : fallback);
}

export async function registerAction(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const role = String(formData.get("role") ?? "CLIENT") === "VENDEUR" ? "VENDEUR" : "CLIENT";
  const shopName = String(formData.get("shopName") ?? "").trim();
  const next = String(formData.get("next") ?? "");

  if (!rateLimit(`register:${email}`, 5, 60_000)) fail("/register", "Trop de tentatives. Réessayez plus tard.");
  if (name.length < 2) fail("/register", "Indiquez votre nom complet.");
  if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(email)) fail("/register", "Adresse email invalide.");
  if (password.length < 8 || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) fail("/register", "Mot de passe : 8 caractères min., une majuscule et un chiffre.");
  if (password !== confirm) fail("/register", "Les mots de passe ne correspondent pas.");
  if (role === "VENDEUR" && shopName.length < 2) fail("/register?vendeur=1", "Indiquez le nom de votre boutique.");

  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) fail(role === "VENDEUR" ? "/register?vendeur=1" : "/register", "Un compte existe déjà avec cet email.");

  const emailToken = crypto.randomBytes(24).toString("hex");
  const user = await prisma.user.create({
    data: {
      name,
      email,
      password: await hashPassword(password),
      role,
      verified: false,
      emailToken,
      referralCode: crypto.randomBytes(4).toString("hex").toUpperCase(),
    },
  });

  if (role === "VENDEUR") {
    let slug = slugify(shopName);
    if (await prisma.vendor.findUnique({ where: { slug } })) slug = `${slug}-${crypto.randomBytes(2).toString("hex")}`;
    const vendor = await prisma.vendor.create({
      data: { userId: user.id, shopName, slug, status: "PENDING", kycStatus: "PENDING", description: `Bienvenue chez ${shopName}.` },
    });
    await prisma.wallet.create({ data: { vendorId: vendor.id } });
    await prisma.notification.create({
      data: { userId: user.id, type: "SYSTEM", title: "Boutique créée", content: "Complétez votre KYC pour être validé par notre équipe.", link: "/vendor/settings" },
    });
  }

  await prisma.notification.create({
    data: { userId: user.id, type: "SYSTEM", title: "Bienvenue sur Akeemarket 🎉", content: "Vérifiez votre email pour débloquer les commandes.", link: "/verify-email?sent=1" },
  });
  const { sent } = await sendVerificationEmail(email, name, emailToken);
  await createSession(user.id);
  await audit("REGISTER", "User", user.id, user.id, role);
  revalidatePath("/", "layout");
  // Without an email provider, the link stays on screen so the account can still be verified.
  redirect(`/verify-email?sent=1${sent ? "" : `&token=${emailToken}`}${next ? `&next=${encodeURIComponent(next)}` : ""}`);
}

export async function logoutAction() {
  const session = await getSession();
  if (session) await audit("LOGOUT", "User", session.id, session.id);
  await destroySession();
  revalidatePath("/", "layout");
  redirect("/");
}

export async function verifyEmailAction(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  const user = await prisma.user.findFirst({ where: { emailToken: token } });
  if (!user) fail("/verify-email", "Lien de vérification invalide ou déjà utilisé.");
  await prisma.user.update({ where: { id: user.id }, data: { verified: true, emailToken: null } });
  await prisma.notification.create({ data: { userId: user.id, type: "SYSTEM", title: "Email vérifié ✅", content: "Vous pouvez maintenant commander." } });
  redirect("/verify-email?verified=1");
}

export async function resendVerifyAction() {
  const session = await getSession();
  if (!session) fail("/login", "Connectez-vous d'abord.");
  const user = await prisma.user.findUnique({ where: { id: session.id } });
  if (!user) fail("/login", "Connectez-vous d'abord.");
  const token = crypto.randomBytes(24).toString("hex");
  await prisma.user.update({ where: { id: session.id }, data: { emailToken: token } });
  const { sent } = await sendVerificationEmail(user.email, user.name, token);
  redirect(`/verify-email?sent=1${sent ? "" : `&token=${token}`}`);
}

export async function forgotPasswordAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!rateLimit(`forgot:${email}`, 5, 60_000)) fail("/forgot-password", "Trop de tentatives.");
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) redirect("/forgot-password?sent=1");
  const token = crypto.randomBytes(24).toString("hex");
  await prisma.passwordReset.create({
    data: { userId: user.id, token, expiresAt: new Date(Date.now() + 3600_000) },
  });
  const { sent } = await sendPasswordResetEmail(user.email, user.name, token);
  redirect(`/forgot-password?sent=1${sent ? "" : `&token=${token}`}`);
}

export async function resetPasswordAction(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 8 || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) fail(`/reset-password?token=${token}`, "Mot de passe trop faible.");
  if (password !== confirm) fail(`/reset-password?token=${token}`, "Les mots de passe ne correspondent pas.");

  const reset = await prisma.passwordReset.findUnique({ where: { token } });
  if (!reset || reset.used || reset.expiresAt < new Date()) fail("/forgot-password", "Lien expiré. Demandez un nouveau lien.");
  await prisma.user.update({ where: { id: reset.userId }, data: { password: await hashPassword(password) } });
  await prisma.passwordReset.update({ where: { id: reset.id }, data: { used: true } });
  redirect("/login?reset=1");
}
