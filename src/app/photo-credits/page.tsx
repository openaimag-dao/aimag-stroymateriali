import type { Metadata } from "next";
import { categoryPhotos } from "@/config/category-photos";
import { categories } from "@/config/site";
import { typePhotos } from "@/config/type-photos";

export const metadata: Metadata = { title: "Авторы фотографий", robots: { index: false } };

export default function PhotoCreditsPage() {
  return (
    <div className="container py-8">
      <h1 className="mb-3 font-display text-[34px] font-semibold tracking-tight">Авторы фотографий</h1>
      <p className="mb-6 max-w-2xl text-sm text-muted-foreground">
        Фото разделов и фото с пометкой «для примера» показывают вид материалов, а не конкретный товар. Взяты из Wikimedia и Pexels, кадрированы и уменьшены.
      </p>
      <ul className="flex flex-col gap-2 text-[15px]">
        {categories.map((c) => {
          const p = categoryPhotos[c.slug];
          if (!p) return null;
          return (
            <li key={c.slug}>
              {c.name}: {p.author ?? "автор не указан"},{" "}
              {p.licenseUrl ? <a href={p.licenseUrl} rel="license noopener" className="underline">{p.license}</a> : p.license},{" "}
              <a href={p.source} rel="noopener" className="underline">источник</a>
            </li>
          );
        })}
        {Object.entries(typePhotos).map(([slug, p]) => (
          <li key={slug}>
            <a href={`/types/${slug}.jpg`} className="underline">Фото «{slug}»</a>: {p.author ?? "автор не указан"},{" "}
            {p.licenseUrl ? <a href={p.licenseUrl} rel="license noopener" className="underline">{p.license}</a> : p.license},{" "}
            <a href={p.source} rel="noopener" className="underline">источник</a>
          </li>
        ))}
      </ul>
    </div>
  );
}
