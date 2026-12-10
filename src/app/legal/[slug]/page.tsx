import { notFound } from "next/navigation";
import { legalPages } from "@/lib/content";
import { Breadcrumbs } from "@/components/ui";

export function generateStaticParams() {
  return Object.keys(legalPages).map((slug) => ({ slug }));
}

export default async function LegalPage(props: { params: Promise<{ slug: string }> }) {
  const params = await props.params;
  const page = legalPages[params.slug];
  if (!page) notFound();

  return (
    <div className="container-page py-8">
      <Breadcrumbs items={[{ label: "Accueil", href: "/" }, { label: "Légal", href: "/legal/cgu" }, { label: page.title }]} />
      <article className="mx-auto max-w-3xl">
        <h1 className="font-heading text-3xl font-bold">{page.title}</h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Dernière mise à jour : {page.updated}</p>
        <div className="mt-6 space-y-5">
          {page.body.split("\n\n").map((block, i) => {
            if (block.startsWith("## ")) {
              return <h2 key={i} className="mt-8 font-heading text-lg font-bold text-brand-700 dark:text-brand-200">{block.replace("## ", "")}</h2>;
            }
            return <p key={i} className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">{block}</p>;
          })}
        </div>
      </article>
    </div>
  );
}
