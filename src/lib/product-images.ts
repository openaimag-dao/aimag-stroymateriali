import "server-only";
import { getSupabase } from "@/lib/supabase/server";

/** id товара → путь фото. Без базы или фото — пустая карта, тогда показываются иллюстрации. */
export async function getProductImages(ids: string[]): Promise<Map<string, string>> {
  const supabase = await getSupabase();
  if (!supabase || ids.length === 0) return new Map();
  const { data } = await supabase.rpc("catalog_images", { p_ids: ids });
  return new Map(((data ?? []) as { id: string; image_path: string }[]).map((r) => [r.id, r.image_path]));
}
