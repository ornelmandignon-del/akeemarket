import { Bell, Heart, LayoutDashboard, LifeBuoy, MapPin, MessageSquare, Package, User } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { DashboardShell, type NavItem } from "@/components/dashboard/shell";
import { PwaInstall } from "@/components/pwa-install";

const nav: NavItem[] = [
  { href: "/account", label: "Vue d'ensemble", icon: <LayoutDashboard className="h-4 w-4" />, exact: true },
  { href: "/account/orders", label: "Mes commandes", icon: <Package className="h-4 w-4" /> },
  { href: "/account/wishlist", label: "Ma wishlist", icon: <Heart className="h-4 w-4" /> },
  { href: "/account/messages", label: "Messagerie", icon: <MessageSquare className="h-4 w-4" /> },
  { href: "/account/notifications", label: "Notifications", icon: <Bell className="h-4 w-4" /> },
  { href: "/account/addresses", label: "Adresses", icon: <MapPin className="h-4 w-4" /> },
  { href: "/account/profile", label: "Mon profil", icon: <User className="h-4 w-4" /> },
  { href: "/account/support", label: "Support", icon: <LifeBuoy className="h-4 w-4" /> },
];

export async function AccountShell({ children, title, subtitle, action }: { children: React.ReactNode; title: string; subtitle?: string; action?: React.ReactNode }) {
  const session = await requireUser(undefined, "/account");
  return (
    <DashboardShell
      title={title}
      subtitle={subtitle}
      nav={nav}
      user={{ name: session.name, email: session.email, avatar: session.avatar }}
      badge={session.role}
      action={<div className="flex flex-wrap items-center gap-2">{action}<PwaInstall variant="site" /></div>}
    >
      {children}
    </DashboardShell>
  );
}
