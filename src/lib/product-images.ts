import "server-only";
import { getSupabase } from "@/lib/supabase/server";
import { typePhotoPath } from "@/lib/type-photo";

/** id товара → путь фото; у товара без своего фото — фото для примера. Без базы — пустая карта, тогда показываются рисунки. */
export async function getProductImages(ids: string[]): Promise<Map<string, string>> {
  const supabase = await getSupabase();
  if (!supabase || ids.length === 0) return new Map();
  const images = new Map<string, string>();
  // функции принимают не больше 1000 id за раз
  for (let i = 0; i < ids.length; i += 1000) {
    const p_ids = ids.slice(i, i + 1000);
    const [own, hints] = await Promise.all([
      supabase.rpc("catalog_images", { p_ids }),
      supabase.rpc("catalog_photo_hints", { p_ids }),
    ]);
    for (const r of (own.data ?? []) as { id: string; image_path: string }[]) images.set(r.id, r.image_path);
    for (const r of (hints.data ?? []) as { id: string; name: string; slug: string; parent_slug: string | null }[]) {
      const path = typePhotoPath(r.name, r.slug, r.parent_slug);
      if (path) images.set(r.id, path);
    }
  }
  return images;
}
