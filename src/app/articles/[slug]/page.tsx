import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { articles, findArticle } from "@/lib/articles";
import { siteConfig, siteUrl } from "@/config/site";
import { breadcrumbJsonLd, jsonLdHtml, openGraphFor } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => articles.map((a) => ({ slug: a.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = findArticle((await params).slug);
  if (!a) return {};
  const path = `/articles/${a.slug}`;
  return { title: a.title, description: a.description, alternates: { canonical: path }, openGraph: openGraphFor(a.title, a.description, path) };
}

export default async function ArticlePage({ params }: Props) {
  const a = findArticle((await params).slug);
  if (!a) notFound();
  const path = `/articles/${a.slug}`;
  return (
    <div className="container flex flex-col gap-5 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLdHtml({
          "@context": "https://schema.org",
          "@type": "Article",
          headline: a.title,
          description: a.description,
          dateModified: a.updated,
          mainEntityOfPage: `${siteUrl}${path}`,
          author: { "@type": "Organization", name: siteConfig.name },
        })}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLdHtml(breadcrumbJsonLd([{ name: "Главная", path: "" }, { name: "Статьи", path: "/articles" }, { name: a.title, path }]))}
      />
      <nav aria-label="Хлебные крошки" className="text-sm text-muted-foreground">
        <Link href="/">Главная</Link> / <Link href="/articles">Статьи</Link>
      </nav>
      <article className="flex max-w-3xl flex-col gap-4 text-[16px] leading-relaxed [&_li]:ml-5">
        <h1 className="font-display text-[30px] font-semibold leading-tight tracking-tight">{a.title}</h1>
        <p className="text-steel-500">{a.intro}</p>
        {a.sections.map((s) => (
          <section key={s.heading} className="flex flex-col gap-3">
            <h2 className="mt-2 font-display text-xl font-semibold">{s.heading}</h2>
            {s.paragraphs?.map((p) => <p key={p}>{p}</p>)}
            {s.list && (
              <ul className="flex list-disc flex-col gap-1">
                {s.list.map((item) => <li key={item}>{item}</li>)}
              </ul>
            )}
          </section>
        ))}
      </article>
      <div className="flex flex-wrap gap-3">
        {a.links.map((l, i) => (
          <Link key={l.href} href={l.href} className={i === 0 ? "btn-signal" : "btn-outline"}>{l.label}</Link>
        ))}
      </div>
    </div>
  );
}
