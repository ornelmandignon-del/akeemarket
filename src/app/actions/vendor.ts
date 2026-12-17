"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { getSession, requireUser, audit } from "@/lib/auth";
import { normalizeVendorBanner, normalizeVendorLogo, slugify } from "@/lib/utils";
import { buildProductSearchText } from "@/lib/product-search";
import { buildImportRows, IMPORT_REPORT_COOKIE, MAX_BYTES, MAX_ERRORS, type ImportCookieReport } from "@/lib/product-import";
import { changeOrderStatusAsVendor } from "@/lib/orders";
import { sendOrderShippedEmail } from "@/lib/mail";

async function myVendor() {
  const session = await requireUser(["VENDEUR", "ADMIN"], "/vendor");
  const vendor = session.vendorId
    ? await prisma.vendor.findUnique({ where: { id: session.vendorId } })
    : session.role === "ADMIN"
      ? await prisma.vendor.findFirst({ orderBy: { createdAt: "asc" } })
      : null;
  if (!vendor) redirect("/become-a-seller");
  return { session, vendor };
}

export async function saveProductAction(formData: FormData) {
  const { session, vendor } = await myVendor();
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2) redirect(id ? `/vendor/products/${id}?error=nom` : "/vendor/products/new?error=nom");

  const price = Math.max(0, Number(formData.get("price") ?? 0));
  const categoryId = String(formData.get("categoryId") ?? "");
  const category = categoryId ? await prisma.category.findUnique({ where: { id: categoryId }, select: { name: true } }) : null;
  const comparePrice = Number(formData.get("comparePrice") ?? 0) || null;
  const stock = Math.max(0, Number(formData.get("stock") ?? 0));
  const imagesRaw = String(formData.get("images") ?? "").trim();
  const images = imagesRaw
    .split(/\n|,/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 6);
  const data = {
    name,
    description: String(formData.get("description") ?? "").trim(),
    shortDescription: String(formData.get("shortDescription") ?? "").slice(0, 200) || null,
    price,
    comparePrice,
    stock,
    stockTracked: true, // le vendeur saisit une quantité réelle
    categoryId,
    brand: String(formData.get("brand") ?? vendor.shopName),
    status: String(formData.get("status") ?? "DRAFT") === "ACTIVE" ? "ACTIVE" : "DRAFT",
    seoTitle: String(formData.get("seoTitle") ?? "") || `${name} — ${vendor.shopName}`,
    seoDescription: String(formData.get("seoDescription") ?? "").slice(0, 160) || null,
    images: JSON.stringify(images.length ? images : [`https://picsum.photos/seed/${slugify(name)}/900/900`]),
    searchText: buildProductSearchText({ name, shortDescription: String(formData.get("shortDescription") ?? "").slice(0, 200) || null, description: String(formData.get("description") ?? "").trim(), brand: String(formData.get("brand") ?? vendor.shopName), category: category?.name }),
  };

  if (id) {
    const existing = await prisma.product.findFirst({ where: { id, vendorId: vendor.id } });
    if (!existing) redirect("/vendor/products?error=droit");
    await prisma.product.update({ where: { id }, data });
    await audit("PRODUCT_UPDATED", "Product", session.id, id);
    revalidatePath("/vendor/products");
    revalidatePath(`/products/${existing.slug}`);
    redirect(`/vendor/products/${id}?saved=1`);
  }

  let slug = slugify(name);
  if (await prisma.product.findUnique({ where: { slug } })) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
  const created = await prisma.product.create({ data: { ...data, slug, vendorId: vendor.id } });
  await audit("PRODUCT_CREATED", "Product", session.id, created.id);
  revalidatePath("/vendor/products");
  redirect(`/vendor/products?saved=1`);
}

const IMPORT_PAGE = "/vendor/products/import";

function saveImportReport(report: ImportCookieReport) {
  cookies().set(IMPORT_REPORT_COOKIE, encodeURIComponent(JSON.stringify(report)), {
    path: IMPORT_PAGE,
    maxAge: 300,
    httpOnly: true,
    sameSite: "lax",
  });
}

/**
 * Create products from a CSV file for the signed-in vendor.
 * Nothing is written when a row is invalid: the valid rows are created and the
 * refused rows come back with their line number.
 */
export async function importProductsAction(formData: FormData) {
  const { session, vendor } = await myVendor();
  const mode: "import" = "import";
  const fail = (message: string): never => {
    saveImportReport({ mode, valid: 0, imported: 0, failed: 0, errors: [], truncated: false, message });
    redirect(IMPORT_PAGE);
  };

  const raw = formData.get("file");
  if (!(raw instanceof File) || raw.size === 0) fail("Choisissez un fichier CSV.");
  const file = raw as File;
  if (file.size > MAX_BYTES) fail("Fichier trop gros : 1 Mo maximum.");

  const [csvText, categories, existing, slugs] = await Promise.all([
    file.text(),
    prisma.category.findMany({ select: { id: true, name: true } }),
    prisma.product.findMany({ where: { vendorId: vendor.id }, select: { name: true } }),
    prisma.product.findMany({ select: { slug: true } }),
  ]);

  const report = buildImportRows(csvText, {
    categories,
    existing,
    slugs: slugs.map((p) => p.slug),
    vendorName: vendor.shopName,
  });
  if (report.error) fail(report.error);

  const base: Omit<ImportCookieReport, "imported"> = {
    mode,
    valid: report.rows.length,
    failed: report.errors.length,
    errors: report.errors.slice(0, MAX_ERRORS),
    truncated: report.errors.length > MAX_ERRORS,
  };

  if (report.rows.length === 0) {
    saveImportReport({ ...base, imported: 0 });
    redirect(IMPORT_PAGE);
  }

  const created = await prisma.$transaction(
    report.rows.map((row) => prisma.product.create({ data: { ...row.data, vendorId: vendor.id } })),
  );
  await audit("PRODUCTS_IMPORTED", "Product", session.id, vendor.id, `${created.length} produits`);
  revalidatePath("/vendor/products");
  revalidatePath("/products");

  saveImportReport({ ...base, imported: created.length });
  redirect(IMPORT_PAGE);
}

export async function deleteProductAction(formData: FormData) {
  const { vendor } = await myVendor();
  const id = String(formData.get("id") ?? "");
  await prisma.product.deleteMany({ where: { id, vendorId: vendor.id } });
  revalidatePath("/vendor/products");
  redirect("/vendor/products?deleted=1");
}

export async function updateOrderItemStatusAction(formData: FormData) {
  const { vendor } = await myVendor();
  const orderId = String(formData.get("orderId") ?? "");
  const status = String(formData.get("status") ?? "PREPARING");
  const result = await changeOrderStatusAsVendor({
    vendorId: vendor.id,
    orderId,
    status,
    tracking: String(formData.get("tracking") ?? ""),
    carrier: String(formData.get("carrier") ?? "Colissimo"),
  });
  if (!result.ok) {
    if (result.reason === "statut") redirect("/vendor/orders");
    if (result.reason === "partage") redirect("/vendor/orders?error=partage");
    redirect("/vendor/orders?error=droit");
  }
  const { order } = result;
  if (status === "SHIPPED") {
    await sendOrderShippedEmail(order.user.email, order.user.name, order.number, order.carrier, order.trackingNumber);
  }
  if (status === "CANCELLED") {
    revalidatePath("/products");
    revalidatePath("/");
  }
  revalidatePath("/vendor/orders");
  redirect("/vendor/orders?saved=1");
}

export async function requestPayoutAction(formData: FormData) {
  const { session, vendor } = await myVendor();
  const amount = Number(formData.get("amount") ?? 0);
  const wallet = await prisma.wallet.findUnique({ where: { vendorId: vendor.id } });
  if (!wallet || amount <= 0 || amount > wallet.balance) redirect("/vendor/wallet?error=montant");
  await prisma.wallet.update({ where: { id: wallet.id }, data: { balance: { decrement: amount }, pending: { increment: amount } } });
  await prisma.transaction.create({ data: { walletId: wallet.id, type: "PAYOUT", amount: -amount, status: "REQUESTED", label: `Demande de retrait — ${vendor.shopName}` } });
  await audit("PAYOUT_REQUESTED", "Wallet", session.id, wallet.id, String(amount));
  revalidatePath("/vendor/wallet");
  redirect("/vendor/wallet?payout=ok");
}

export async function updateShopAction(formData: FormData) {
  const { vendor } = await myVendor();
  await prisma.vendor.update({
    where: { id: vendor.id },
    data: {
      shopName: String(formData.get("shopName") ?? vendor.shopName),
      description: String(formData.get("description") ?? ""),
      logo: normalizeVendorLogo(String(formData.get("logo") ?? "")),
      banner: normalizeVendorBanner(String(formData.get("banner") ?? "")),
      returnPolicy: String(formData.get("returnPolicy") ?? ""),
      iban: String(formData.get("iban") ?? "") || null,
      city: String(formData.get("city") ?? ""),
      country: String(formData.get("country") ?? "France"),
      kycStatus: String(formData.get("iban") ?? "") ? "SUBMITTED" : vendor.kycStatus,
    },
  });
  revalidatePath("/vendor/settings");
  redirect("/vendor/settings?saved=1");
}

export async function replyReviewAction(formData: FormData) {
  const { vendor } = await myVendor();
  const id = String(formData.get("id") ?? "");
  const reply = String(formData.get("reply") ?? "").trim().slice(0, 600);
  const review = await prisma.review.findUnique({ where: { id }, include: { product: true } });
  if (review && review.product.vendorId === vendor.id) {
    await prisma.review.update({ where: { id }, data: { reply: reply || null } });
  }
  revalidatePath("/vendor/reviews");
  redirect("/vendor/reviews?saved=1");
}
