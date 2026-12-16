import { NextResponse } from "next/server";
import { getSiteSettings } from "@/lib/site-settings";
import { buildManifest } from "@/lib/pwa";

export const dynamic = "force-dynamic";

/** Manifeste PWA de l'administration : application séparée du site. */
export async function GET() {
  const settings = await getSiteSettings();
  return NextResponse.json(buildManifest("admin", settings), {
    headers: { "Content-Type": "application/manifest+json", "Cache-Control": "no-store" },
  });
}
