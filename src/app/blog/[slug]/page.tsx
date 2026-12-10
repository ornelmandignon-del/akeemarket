import Link from "next/link";
import { notFound } from "next/navigation";
import { blogPosts } from "@/lib/content";
import { Breadcrumbs } from "@/components/ui";
import { dateLabel } from "@/lib/utils";

export function generateStaticParams() {
  return blogPosts.map((p) => ({ slug: p.slug }));
}

export default async function BlogPostPage(props: { params: Promise<{ slug: string }> }) {
  const params = await props.params;
  const post = blogPosts.find((p) => p.slug === params.slug);
  if (!post) notFound();
  const others = blogPosts.filter((p) => p.slug !== post.slug).slice(0, 2);

  return (
    <div className="container-page py-8">
      <Breadcrumbs items={[{ label: "Accueil", href: "/" }, { label: "Blog", href: "/blog" }, { label: post.title }]} />
      <article className="mx-auto max-w-3xl">
        <span className="pill bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200">{post.category}</span>
        <h1 className="mt-3 font-heading text-3xl font-bold leading-tight sm:text-4xl">{post.title}</h1>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{post.author} · {dateLabel(post.date)} · {post.readTime} min de lecture</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={post.image} alt="" className="mt-5 aspect-[16/9] w-full rounded-2xl object-cover" />
        <div className="mt-6 space-y-4">
          {post.content.split("\n\n").map((block, i) =>
            block.startsWith("## ") ? (
              <h2 key={i} className="mt-8 font-heading text-xl font-bold">{block.replace("## ", "")}</h2>
            ) : (
              <p key={i} className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">{block}</p>
            )
          )}
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {others.map((o) => (
            <Link key={o.slug} href={`/blog/${o.slug}`} className="card p-4 transition hover:border-brand-300">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-action-500">{o.category}</p>
              <p className="mt-1 font-heading text-sm font-bold leading-snug">{o.title}</p>
              <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{o.excerpt}</p>
            </Link>
          ))}
        </div>
      </article>
    </div>
  );
}
