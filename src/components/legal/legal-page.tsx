import Link from "next/link";
import { siteConfig } from "@/config/site";
import { formatDocDate } from "@/lib/documents";

const links = [
  { href: "/legal/offer", label: "Договор поставки" },
  { href: "/legal/privacy", label: "Персональные данные" },
  { href: "/legal/delivery", label: "Доставка и возврат" },
];

/** Общая обёртка юридических страниц: заголовок, дата редакции, меню между страницами. */
export function LegalPage({ title, current, children }: { title: string; current: string; children: React.ReactNode }) {
  return (
    <div className="container flex flex-col gap-6 py-8">
      <nav aria-label="Документы" className="flex flex-wrap gap-3 text-sm">
        {links.map((l) =>
          l.href === current ? (
            <span key={l.href} className="font-semibold">{l.label}</span>
          ) : (
            <Link key={l.href} href={l.href} className="underline">{l.label}</Link>
          ),
        )}
      </nav>
      <article className="flex max-w-3xl flex-col gap-4 text-[15px] leading-relaxed [&_h2]:mt-4 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-semibold [&_li]:ml-5 [&_ol]:list-decimal [&_ul]:list-disc">
        <h1 className="font-display text-[28px] font-semibold tracking-tight">{title}</h1>
        <p className="text-sm text-steel-500">
          Редакция от {formatDocDate(siteConfig.legal.updated)}. Продавец: {siteConfig.legal.seller}, {siteConfig.legal.sellerCity}.
        </p>
        {children}
      </article>
    </div>
  );
}
