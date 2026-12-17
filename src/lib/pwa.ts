import { existsSync } from "node:fs";
import { join } from "node:path";
import type { SiteSettings } from "@/lib/site-settings";

export type PwaKind = "site" | "admin";

/** Une icône locale doit exister dans public/ pour être déclarée au navigateur. */
function usableIcon(src: string): boolean {
  if (!src.startsWith("/")) return true;
  return existsSync(join(process.cwd(), "public", src.split("?")[0]));
}

function iconType(src: string): string {
  const ext = src.split("?")[0].split(".").pop()?.toLowerCase();
  if (ext === "svg") return "image/svg+xml";
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  if (ext === "webp") return "image/webp";
  if (ext === "ico") return "image/x-icon";
  return "image/png";
}

/**
 * Manifeste PWA. Le favicon téléversé sert de logo d'installation ; les PNG
 * livrés avec le projet servent de secours.
 */
export function buildManifest(kind: PwaKind, settings: SiteSettings) {
  const isAdmin = kind === "admin";
  const name = isAdmin ? settings.adminPwaName : settings.pwaName;
  const shortName = isAdmin ? settings.adminPwaShortName : settings.pwaShortName;
  const favicon = settings.favicon && usableIcon(settings.favicon) ? settings.favicon : "";

  return {
    name,
    short_name: shortName,
    description: settings.pwaDescription,
    start_url: isAdmin ? "/admin" : "/",
    scope: isAdmin ? "/admin" : "/",
    display: "standalone",
    orientation: "portrait-primary" as const,
    background_color: isAdmin ? "#0b1220" : "#ffffff",
    theme_color: isAdmin ? "#0F172A" : settings.themeColor,
    lang: "fr",
    categories: isAdmin ? ["business"] : ["shopping"],
    icons: [
      ...(favicon ? [{ src: favicon, sizes: "any", type: iconType(favicon), purpose: "any" }] : []),
      { src: "/pwa/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/pwa/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
