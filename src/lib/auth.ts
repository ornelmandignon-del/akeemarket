import "server-only";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { prisma } from "./prisma";

export const SESSION_COOKIE = "akee_session";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 days

function secret() {
  return new TextEncoder().encode(process.env.AKEE_JWT_SECRET ?? "akeemarket-dev-secret");
}

export type Role = "CLIENT" | "VENDEUR" | "ADMIN";
export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  avatar: string | null;
  verified: boolean;
  vendorId: string | null;
  vendorStatus: string | null;
};

export async function hashPassword(plain: string) {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string) {
  return bcrypt.compare(plain, hash);
}

export async function createSession(userId: string) {
  const token = await new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function getSession(): Promise<SessionUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    const user = await prisma.user.findUnique({
      where: { id: String(payload.sub) },
      include: { vendor: { select: { id: true, status: true } } },
    });
    if (!user || user.status === "BANNED") return null;
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role as Role,
      avatar: user.avatar,
      verified: user.verified,
      vendorId: user.vendor?.id ?? null,
      vendorStatus: user.vendor?.status ?? null,
    };
  } catch {
    return null;
  }
}

/** Get the session or redirect to login. */
export async function requireUser(roles?: Role[], nextPath?: string): Promise<SessionUser> {
  const session = await getSession();
  if (!session) redirect(`/login${nextPath ? `?next=${encodeURIComponent(nextPath)}` : ""}`);
  if (roles && !roles.includes(session.role)) redirect("/");
  return session;
}

export function isAdmin(u: SessionUser | null) {
  return u?.role === "ADMIN";
}

export function isVendor(u: SessionUser | null) {
  return u?.role === "VENDEUR" || u?.role === "ADMIN";
}

/** Very small in-memory rate limiter (per process). Good enough for demo/dev. */
const buckets = new Map<string, { count: number; ts: number }>();

export function rateLimit(key: string, limit = 8, windowMs = 60_000) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || now - b.ts > windowMs) {
    buckets.set(key, { count: 1, ts: now });
    return true;
  }
  b.count += 1;
  return b.count <= limit;
}

export async function audit(action: string, entity: string, userId?: string | null, entityId?: string | null, metadata?: string) {
  try {
    await prisma.auditLog.create({ data: { action, entity, userId: userId ?? null, entityId: entityId ?? null, metadata } });
  } catch {
    /* audit must never break the request */
  }
}
