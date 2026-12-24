import type { Metadata } from "next";
import Link from "next/link";
import { articles } from "@/lib/articles";

export const metadata: Metadata = {
  title: "Статьи: расчёт и закупка стройматериалов",
  description: "Как посчитать кровлю, гипсокартон и фундамент и как ТОО и ИП купить стройматериалы оптом.",
  alternates: { canonical: "/articles" },
};

export default function ArticlesPage() {
  return (
    <div className="container flex flex-col gap-6 py-8">
      <h1 className="font-display text-[34px] font-semibold tracking-tight">Статьи</h1>
      <ul className="grid gap-4 md:grid-cols-2">
        {articles.map((a) => (
          <li key={a.slug}>
            <Link href={`/articles/${a.slug}`} className="card flex h-full flex-col gap-2 p-5 hover:border-signal">
              <span className="text-[17px] font-semibold">{a.title}</span>
              <span className="text-sm text-muted-foreground">{a.description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
