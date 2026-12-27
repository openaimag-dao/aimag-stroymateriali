import "server-only";
import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { categories } from "@/config/site";
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from "@/lib/supabase/env";
import { buildMenu, type CategoryRow, type GroupRow, type MenuSection } from "@/lib/catalog-menu-build";

async function load(): Promise<MenuSection[]> {
  if (!isSupabaseConfigured()) return buildMenu([...categories], [], []);
  const supabase = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
  const [cats, groups] = await Promise.all([
    supabase.from("categories").select("id, parent_id, slug, name").order("sort"),
    supabase.from("product_groups").select("id, name, category_id").eq("is_active", true).order("sort").order("name"),
  ]);
  if (cats.error || groups.error) throw new Error(cats.error?.message ?? groups.error?.message);
  return buildMenu([...categories], cats.data as CategoryRow[], groups.data as GroupRow[]);
}

const cached = unstable_cache(load, ["catalog-menu"], { revalidate: 3600 });

/** Разделы и подразделы для меню. Если база не ответила — только разделы, без подразделов. */
export async function getCatalogMenu(): Promise<MenuSection[]> {
  try {
    return await cached();
  } catch (e) {
    console.error("catalog menu", e instanceof Error ? e.message : e);
    return buildMenu([...categories], [], []);
  }
}
