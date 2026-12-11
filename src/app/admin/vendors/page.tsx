import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/admin-shell";
import { Alert, StatusPill } from "@/components/ui";
import { setVendorStatusAction } from "@/app/actions/admin";
import { DEFAULT_VENDOR_LOGO, formatPrice } from "@/lib/utils";

export const metadata = { title: "Vendeurs" };

export default async function AdminVendorsPage(props: { searchParams: Promise<{ saved?: string }> }) {
  const searchParams = await props.searchParams;
  const vendors = await prisma.vendor.findMany({
    include: { user: true, _count: { select: { products: true, orderItems: true } }, wallet: true },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
  });

  return (
    <AdminShell title="Vendeurs & KYC" subtitle={`${vendors.length} boutique(s) — validez les dossiers KYC`}>
      {searchParams.saved && <div className="mb-4"><Alert tone="success">Statut du vendeur mis à jour et notifié.</Alert></div>}

      <div className="card overflow-x-auto">
        <table className="table-base">
          <thead><tr><th>Boutique</th><th>Contact</th><th>Produits</th><th>Solde</th><th>KYC</th><th>Statut</th><th className="text-right">Actions</th></tr></thead>
          <tbody>
            {vendors.map((v) => (
              <tr key={v.id}>
                <td>
                  <div className="flex items-center gap-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={v.logo || DEFAULT_VENDOR_LOGO} alt="" className="h-8 w-8 rounded-lg object-cover" />
                    <div>
                      <Link href={`/vendors/${v.slug}`} className="text-sm font-medium hover:text-brand-600">{v.shopName}</Link>
                      <p className="text-[11px] text-slate-500">{v.city}, {v.country} · {v.commission} %</p>
                    </div>
                  </div>
                </td>
                <td className="text-xs">
                  <p>{v.user.name}</p>
                  <p className="text-slate-500">{v.user.email}</p>
                </td>
                <td className="text-xs">{v._count.products}</td>
                <td className="text-xs font-semibold">{formatPrice(v.wallet?.balance ?? 0)}</td>
                <td><StatusPill status={v.kycStatus} /></td>
                <td><StatusPill status={v.status} /></td>
                <td>
                  <div className="flex flex-wrap justify-end gap-1.5">
                    <form action={setVendorStatusAction}>
                      <input type="hidden" name="id" value={v.id} />
                      <input type="hidden" name="status" value="APPROVED" />
                      <input type="hidden" name="kycStatus" value="VERIFIED" />
                      <button className="rounded border border-emerald-200 px-2 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50" disabled={v.status === "APPROVED" && v.kycStatus === "VERIFIED"}>Valider</button>
                    </form>
                    <form action={setVendorStatusAction}>
                      <input type="hidden" name="id" value={v.id} />
                      <input type="hidden" name="status" value="PENDING" />
                      <input type="hidden" name="kycStatus" value="REJECTED" />
                      <button className="rounded border border-amber-200 px-2 py-1 text-[11px] font-semibold text-amber-700 hover:bg-amber-50">Rejeter KYC</button>
                    </form>
                    <form action={setVendorStatusAction}>
                      <input type="hidden" name="id" value={v.id} />
                      <input type="hidden" name="status" value="SUSPENDED" />
                      <input type="hidden" name="kycStatus" value={v.kycStatus} />
                      <button className="rounded border border-red-200 px-2 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50">Suspendre</button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
