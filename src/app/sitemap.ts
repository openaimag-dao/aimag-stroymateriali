import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { categories as staticCategories, siteUrl } from "@/config/site";
import { articles } from "@/lib/articles";
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from "@/lib/supabase/env";

export const revalidate = 3600;

/** Разделы каталога: из базы (структура видна всем), без базы — стартовый список. */
async function categorySlugs(): Promise<string[]> {
  if (!isSupabaseConfigured()) return staticCategories.map((c) => c.slug);
  const supabase = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
  const { data, error } = await supabase.from("categories").select("slug").order("sort");
  if (error || !data?.length) return staticCategories.map((c) => c.slug);
  return data.map((r) => r.slug as string);
}

/** Страницы товаров (публичная функция без закупки). */
async function productIds(): Promise<{ id: string; updated_at: string }[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
  // ответ ограничен 1000 строк, поэтому читаем порциями
  const all: { id: string; updated_at: string }[] = [];
  for (let from = 0; from < 40000; from += 1000) {
    const { data, error } = await supabase.rpc("catalog_product_ids").range(from, from + 999);
    if (error || !data) break;
    all.push(...(data as { id: string; updated_at: string }[]));
    if (data.length < 1000) break;
  }
  return all;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const pages: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${siteUrl}/catalog`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${siteUrl}/spec`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteUrl}/about`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: `${siteUrl}/calc`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${siteUrl}/calc/roof`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteUrl}/calc/foundation`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteUrl}/calc/walls`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteUrl}/legal/offer`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${siteUrl}/legal/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${siteUrl}/legal/delivery`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
  ];
  pages.push({ url: `${siteUrl}/articles`, lastModified: now, changeFrequency: "monthly", priority: 0.6 });
  for (const a of articles) {
    pages.push({ url: `${siteUrl}/articles/${a.slug}`, lastModified: new Date(a.updated), changeFrequency: "monthly", priority: 0.6 });
  }
  for (const slug of await categorySlugs()) {
    pages.push({ url: `${siteUrl}/catalog/${slug}`, lastModified: now, changeFrequency: "daily", priority: 0.8 });
  }
  for (const p of await productIds()) {
    pages.push({ url: `${siteUrl}/product/${p.id}`, lastModified: new Date(p.updated_at), changeFrequency: "weekly", priority: 0.6 });
  }
  return pages;
}
