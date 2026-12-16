import { BarChart3, Chrome, Globe, LifeBuoy, LayoutGrid, Package, Palette, Percent, ScrollText, Search, Settings, ShoppingBag, Store, Users, Wallet } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { DashboardShell, type NavItem } from "@/components/dashboard/shell";
import { PwaInstall } from "@/components/pwa-install";

const nav: NavItem[] = [
  { href: "/admin", label: "Tableau de bord", icon: <BarChart3 className="h-4 w-4" />, exact: true },
  { href: "/admin/users", label: "Utilisateurs", icon: <Users className="h-4 w-4" /> },
  { href: "/admin/vendors", label: "Vendeurs & KYC", icon: <Store className="h-4 w-4" /> },
  { href: "/admin/products", label: "Modération produits", icon: <Package className="h-4 w-4" /> },
  { href: "/admin/orders", label: "Commandes", icon: <ShoppingBag className="h-4 w-4" /> },
  { href: "/admin/payouts", label: "Retraits vendeurs", icon: <Wallet className="h-4 w-4" /> },
  { href: "/admin/categories", label: "Catégories", icon: <LayoutGrid className="h-4 w-4" /> },
  { href: "/admin/coupons", label: "Codes promo", icon: <Percent className="h-4 w-4" /> },
  { href: "/admin/support", label: "Support", icon: <LifeBuoy className="h-4 w-4" /> },
  { href: "/admin/audit", label: "Journal d'audit", icon: <ScrollText className="h-4 w-4" /> },
  { href: "/admin/appearance", label: "Apparence & PWA", icon: <Palette className="h-4 w-4" /> },
  { href: "/admin/seo", label: "Référencement", icon: <Search className="h-4 w-4" /> },
  { href: "/admin/google", label: "Google", icon: <Chrome className="h-4 w-4" /> },
  { href: "/admin/settings", label: "Paramètres", icon: <Settings className="h-4 w-4" /> },
  { href: "/admin/localization", label: "Langues & devises", icon: <Globe className="h-4 w-4" /> },
];

export async function AdminShell({ children, title, subtitle, action }: { children: React.ReactNode; title: string; subtitle?: string; action?: React.ReactNode }) {
  const session = await requireUser(["ADMIN"], "/admin");
  return (
    <DashboardShell
      title={title}
      subtitle={subtitle}
      nav={nav}
      user={{ name: session.name, email: session.email, avatar: session.avatar }}
      badge="Super admin"
      action={<div className="flex flex-wrap items-center gap-2">{action}<PwaInstall variant="admin" /></div>}
    >
      {children}
    </DashboardShell>
  );
}
