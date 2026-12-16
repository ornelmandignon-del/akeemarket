import { NextResponse } from "next/server";
import { getSiteSettings } from "@/lib/site-settings";
import { buildManifest } from "@/lib/pwa";

export const dynamic = "force-dynamic";

/** Manifeste du site et du tableau de bord client, réglé depuis l'admin. */
export async function GET() {
  const settings = await getSiteSettings();
  return NextResponse.json(buildManifest("site", settings), {
    headers: { "Content-Type": "application/manifest+json", "Cache-Control": "no-store" },
  });
}
