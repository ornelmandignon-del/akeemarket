"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function setLocaleAction(locale: string, path: string) {
  if (!["fr", "en", "it", "de", "sl", "sk", "ro"].includes(locale)) return;
  (await cookies()).set("akee_locale", locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath(path || "/");
}

export async function subscribeNewsletter(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  if (!email.includes("@")) redirect("/?newsletter=error#newsletter");
  redirect("/?newsletter=ok#newsletter");
}

export async function sendContactMessage(formData: FormData) {
  const session = await getSession();
  if (session) {
    await prisma.ticket.create({
      data: {
        userId: session.id,
        subject: String(formData.get("subject") ?? "Contact"),
        content: String(formData.get("message") ?? ""),
        priority: "NORMAL",
      },
    });
    redirect("/contact?sent=1");
  }
  redirect("/contact?sent=1");
}
