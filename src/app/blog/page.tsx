import Link from "next/link";
import { blogPosts } from "@/lib/content";
import { Breadcrumbs } from "@/components/ui";
import { dateLabel } from "@/lib/utils";

export const metadata = { title: "Blog" };

export default function BlogPage() {
  return (
    <div className="container-page py-8">
      <Breadcrumbs items={[{ label: "Accueil", href: "/" }, { label: "Blog" }]} />
      <h1 className="font-heading text-3xl font-bold">Le blog Akeemarket</h1>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Conseils pour vendre, acheter et faire grandir votre boutique.</p>

      <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {blogPosts.map((p) => (
          <article key={p.slug} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-card dark:border-slate-800 dark:bg-slate-900">
            <Link href={`/blog/${p.slug}`} className="block aspect-[16/9] overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.image} alt="" loading="lazy" className="h-full w-full object-cover transition group-hover:scale-105" />
            </Link>
            <div className="p-5">
              <div className="flex items-center gap-2 text-[11px] font-medium">
                <span className="pill bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200">{p.category}</span>
                <span className="text-slate-400">{dateLabel(p.date)} · {p.readTime} min</span>
              </div>
              <Link href={`/blog/${p.slug}`}>
                <h2 className="mt-2 font-heading text-lg font-bold leading-snug hover:text-brand-600 dark:hover:text-brand-300">{p.title}</h2>
              </Link>
              <p className="mt-2 line-clamp-3 text-sm text-slate-600 dark:text-slate-400">{p.excerpt}</p>
              <Link href={`/blog/${p.slug}`} className="mt-3 inline-block text-sm font-semibold text-brand-600 hover:underline dark:text-brand-300">Lire l&apos;article →</Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
