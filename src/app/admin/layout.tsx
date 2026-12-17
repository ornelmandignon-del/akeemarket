import type { Metadata } from "next";
import { AdminServiceWorker } from "@/components/admin-sw-register";
import { getSiteSettings } from "@/lib/site-settings";

/** L'administration utilise son propre manifeste et son propre service worker. */
export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  return {
    manifest: "/admin.webmanifest",
    applicationName: settings.adminPwaName,
  };
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <AdminServiceWorker />
    </>
  );
}
