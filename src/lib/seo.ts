import { siteConfig, siteUrl } from "@/config/site";

/** Обрезает описание для поисковой выдачи по границе слова. */
export function clip(text: string, max = 180): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), 0) || cut.length).replace(/[\s,.;:—-]+$/, "")}…`;
}

/** Описание раздела каталога: у подразделов — примеры товаров, иначе список подразделов. */
export function categoryDescription(name: string, children: string[], examples: string[]): string {
  const items = children.length ? children.map((c) => c.toLowerCase()) : examples.slice(0, 3);
  const head = `${name} оптом в ${siteConfig.city}е для ТОО и ИП`;
  // только целые названия, сколько помещается: обрывок в выдаче выглядит хуже, чем их отсутствие
  const fit: string[] = [];
  for (const item of items) {
    if (`${head}: ${[...fit, item].join(", ")}`.length <= 140) fit.push(item);
  }
  return `${head}${fit.length ? `: ${fit.join(", ")}` : ""}. КП и счёт с НДС, доставка по Казахстану.`;
}

/** openGraph страницы заменяет общий целиком, поэтому картинку и название сайта задаём заново. */
export function openGraphFor(title: string, description: string, path: string) {
  return { type: "website" as const, locale: "ru_KZ", siteName: siteConfig.name, title, description, url: path, images: ["/opengraph-image"] };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: `${siteUrl}${it.path}` })),
  };
}

/** JSON для <script>: «<» экранируем, чтобы название товара не могло закрыть тег. */
export function jsonLdHtml(data: unknown): { __html: string } {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}
