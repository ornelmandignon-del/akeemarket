"use client";

import { useEffect } from "react";

/** Enregistre le service worker de l'admin. Séparé du service worker du site. */
export function AdminServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    const id = window.setTimeout(() => {
      navigator.serviceWorker.register("/admin-sw.js", { scope: "/admin" }).catch(() => null);
    }, 1500);
    return () => window.clearTimeout(id);
  }, []);
  return null;
}
