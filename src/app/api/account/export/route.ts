import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** RGPD: export all personal data as JSON. */
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: session.id },
    include: {
      addresses: true,
      orders: { include: { items: true } },
      reviews: true,
      wishlist: { include: { product: { select: { name: true, slug: true } } } },
      notifications: true,
      tickets: true,
    },
  });
  if (!user) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const { password, twoFASecret, emailToken, ...safe } = user;
  const res = NextResponse.json({ exportedAt: new Date().toISOString(), account: safe });
  res.headers.set("Content-Disposition", `attachment; filename="akeemarket-data-${session.id}.json"`);
  return res;
}
