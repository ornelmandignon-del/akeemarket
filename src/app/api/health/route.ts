import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  let db = "down";
  try {
    await prisma.$queryRaw`SELECT 1`;
    db = "up";
  } catch {
    db = "down";
  }
  return NextResponse.json(
    { status: db === "up" ? "ok" : "degraded", service: "akeemarket", db, uptime: Math.round(process.uptime()), timestamp: new Date().toISOString() },
    { status: db === "up" ? 200 : 503 }
  );
}
