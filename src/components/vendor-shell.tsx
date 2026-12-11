import { redirect } from "next/navigation";
import { BarChart3, MessageSquare, Package, ReceiptText, Settings, ShoppingCart, Star, Wallet } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DashboardShell, type NavItem } from "@/components/dashboard/shell";
import { DEFAULT_VENDOR_LOGO } from "@/lib/utils";

const nav: NavItem[] = [
  { href: "/vendor", label: "Tableau de bord", icon: <BarChart3 className="h-4 w-4" />, exact: true },
  { href: "/vendor/products", label: "Produits", icon: <Package className="h-4 w-4" /> },
  { href: "/vendor/orders", label: "Commandes", icon: <ShoppingCart className="h-4 w-4" /> },
  { href: "/vendor/wallet", label: "Finances", icon: <Wallet className="h-4 w-4" /> },
  { href: "/vendor/reviews", label: "Avis", icon: <Star className="h-4 w-4" /> },
  { href: "/account/messages", label: "Messagerie", icon: <MessageSquare className="h-4 w-4" /> },
  { href: "/vendor/settings", label: "Ma boutique", icon: <Settings className="h-4 w-4" /> },
  { href: "/account/orders", label: "Mes achats", icon: <ReceiptText className="h-4 w-4" /> },
];

export async function getVendorContext() {
  const session = await requireUser(["VENDEUR", "ADMIN"], "/vendor");
  const vendor = session.vendorId ? await prisma.vendor.findUnique({ where: { id: session.vendorId } }) : null;
  if (!vendor) redirect("/become-a-seller");
  return { session, vendor };
}

export async function VendorShell({ children, title, subtitle, action }: { children: React.ReactNode; title: string; subtitle?: string; action?: React.ReactNode }) {
  const { session, vendor } = await getVendorContext();
  return (
    <DashboardShell
      title={title}
      subtitle={subtitle}
      nav={nav}
      user={{ name: vendor.shopName, email: session.email, avatar: vendor.logo || DEFAULT_VENDOR_LOGO }}
      badge={vendor.status === "APPROVED" ? "Boutique vérifiée" : `Statut : ${vendor.status}`}
      action={action}
    >
      {children}
    </DashboardShell>
  );
}
