import { clsx, type ClassValue } from "clsx";

/** Avatar neutre pour une boutique sans logo. */
export const DEFAULT_VENDOR_LOGO = "/img/avatars/default.svg";
export const DEFAULT_VENDOR_BANNER = "/img/vendor-banners/shop.svg";

/** Bannières illustrées autorisées. Une photo produit est refusée. */
export const VENDOR_BANNERS = [
  { value: "/img/vendor-banners/shop.svg", label: "Boutique — façade" },
  { value: "/img/vendor-banners/market.svg", label: "Boutique — étals" },
] as const;

/** Avatars illustrés autorisés comme logo de boutique. Une photo produit est refusée. */
export const VENDOR_AVATARS = [
  { value: "/img/avatars/default.svg", label: "Boutique — gris" },
  { value: "/img/avatars/store.svg", label: "Boutique — vert" },
  { value: "/img/avatars/placeholder.svg", label: "Profil — bleu" },
] as const;

/** Renvoie la bannière seulement si elle est dans la liste, sinon null (= bannière par défaut). */
export function normalizeVendorBanner(value: string | null | undefined): string | null {
  const banner = (value ?? "").trim();
  return VENDOR_BANNERS.some((item) => item.value === banner) ? banner : null;
}

/** Renvoie le logo seulement si c'est un avatar de la liste, sinon null (= avatar par défaut). */
export function normalizeVendorLogo(value: string | null | undefined): string | null {
  const logo = (value ?? "").trim();
  return VENDOR_AVATARS.some((avatar) => avatar.value === logo) ? logo : null;
}

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function formatPrice(value: number, currency = "EUR", locale = "fr-FR") {
  return new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 2 }).format(value / 100);
}

export function parseImages(images: string | null | undefined): string[] {
  if (!images) return [];
  try {
    const arr = JSON.parse(images);
    return Array.isArray(arr) ? arr.filter(Boolean) : [];
  } catch {
    return [];
  }
}

export function parseJson<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function slugify(input: string) {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

export function orderNumber() {
  return `AK-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 899999)}`;
}

export function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function dateLabel(date: Date | string, locale = "fr-FR") {
  return new Intl.DateTimeFormat(locale, { day: "2-digit", month: "short", year: "numeric" }).format(new Date(date));
}

export const STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  PAID: "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300",
  PREPARING: "bg-indigo-100 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300",
  SHIPPED: "bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300",
  DELIVERED: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
  CANCELLED: "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300",
  REFUNDED: "bg-slate-200 text-slate-700 dark:bg-slate-500/20 dark:text-slate-300",
  REQUESTED: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  VALIDATED: "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300",
  REJECTED: "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300",
  ACTIVE: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
  APPROVED: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
  VERIFIED: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
  SUBMITTED: "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300",
  DRAFT: "bg-slate-200 text-slate-700 dark:bg-slate-500/20 dark:text-slate-300",
  SUSPENDED: "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300",
  BANNED: "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300",
  OPEN: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  CLOSED: "bg-slate-200 text-slate-700 dark:bg-slate-500/20 dark:text-slate-300",
};

export const ORDER_STEPS = ["PENDING", "PAID", "PREPARING", "SHIPPED", "DELIVERED"] as const;

export function orderProgress(status: string) {
  const idx = ORDER_STEPS.indexOf(status as (typeof ORDER_STEPS)[number]);
  return idx < 0 ? 0 : Math.round(((idx + 1) / ORDER_STEPS.length) * 100);
}

export const PAYMENT_LABELS: Record<string, string> = {
  CARD: "Carte bancaire (Stripe)",
  PAYPAL: "PayPal",
  COD: "Paiement à la livraison",
  TRANSFER: "Virement bancaire",
};

export const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING: "En attente du virement",
  PAID: "Payée",
  PREPARING: "En préparation",
  SHIPPED: "Expédiée",
  DELIVERED: "Livrée",
  CANCELLED: "Annulée",
  REFUNDED: "Remboursée",
};

/** French labels for the statuses shown in pills outside orders. */
export const STATUS_LABELS: Record<string, string> = {
  PENDING: "En attente",
  ACTIVE: "Actif",
  APPROVED: "Approuvé",
  VERIFIED: "Vérifié",
  SUBMITTED: "En vérification",
  DRAFT: "Brouillon",
  REJECTED: "Refusé",
  SUSPENDED: "Suspendu",
  BANNED: "Banni",
  OPEN: "Ouvert",
  CLOSED: "Fermé",
  COMPLETED: "Terminé",
  FAILED: "Échoué",
  REQUESTED: "Demandé",
  VALIDATED: "Validé",
  PAID: "Payé",
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  PENDING: "En attente de virement",
  PAID: "Payé",
  REFUNDED: "Remboursé",
  FAILED: "Échoué",
};

export const PAYMENT_SHORT: Record<string, string> = {
  CARD: "Carte",
  PAYPAL: "PayPal",
  COD: "À la livraison",
  TRANSFER: "Virement bancaire",
};
