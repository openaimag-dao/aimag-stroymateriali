"use server";

import { revalidatePath } from "next/cache";
import { likeEscape, searchWords, skuCandidates } from "@/lib/photo-file";
import { requireStaff } from "@/lib/staff";

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const UUID = /^[0-9a-f-]{36}$/i;

type Failure = { error?: "file" | "format" | "upload" | "filter" };

function photo(form: FormData): { file: File; ext: string } | Failure {
  const file = form.get("photo");
  if (!(file instanceof File) || file.size === 0) return { error: "file" };
  const ext = EXT[file.type];
  return !ext || file.size > 3 * 1024 * 1024 ? { error: "format" } : { file, ext };
}

/** Загружает фото и ставит его товару или сразу всем вариантам его группы. */
export async function uploadProductPhoto(form: FormData): Promise<Failure> {
  const { supabase } = await requireStaff();
  const id = String(form.get("productId") ?? "");
  const groupId = String(form.get("groupId") ?? "");
  if (!UUID.test(id)) return { error: "file" };
  const f = photo(form);
  if (!("file" in f)) return f;

  const path = `${id}/${Date.now()}.${f.ext}`;
  const up = await supabase.storage.from("product-images").upload(path, f.file, { contentType: f.file.type });
  if (up.error) return { error: "upload" };

  const q = supabase.from("products").update({ image_path: path });
  const toGroup = form.get("wholeGroup") === "on" && UUID.test(groupId);
  const { error } = await (toGroup ? q.eq("group_id", groupId) : q.eq("id", id));
  if (error) return { error: "upload" };

  revalidatePath("/admin/photos");
  return {};
}

/** Одно фото на все найденные товары, у которых фото ещё нет. */
export async function uploadForFound(form: FormData): Promise<Failure & { count?: number }> {
  const { supabase } = await requireStaff();
  const category = String(form.get("category") ?? "");
  const words = searchWords(String(form.get("q") ?? ""));
  // без поиска и раздела фото досталось бы всему каталогу
  if (!UUID.test(category) && words.length === 0) return { error: "filter" };
  const f = photo(form);
  if (!("file" in f)) return f;

  const path = `shared/${Date.now()}.${f.ext}`;
  const up = await supabase.storage.from("product-images").upload(path, f.file, { contentType: f.file.type });
  if (up.error) return { error: "upload" };

  let q = supabase.from("products").update({ image_path: path }, { count: "exact" }).eq("is_active", true).is("image_path", null);
  if (UUID.test(category)) q = q.eq("category_id", category);
  for (const w of words) q = q.ilike("name", `%${likeEscape(w)}%`);
  const { error, count } = await q;
  if (error) return { error: "upload" };

  revalidatePath("/admin/photos");
  return { count: count ?? 0 };
}

/** Товар по имени файла с артикулом. */
export async function findBySku(fileName: string): Promise<string | null> {
  const { supabase } = await requireStaff();
  for (const sku of skuCandidates(String(fileName))) {
    const { data } = await supabase.from("products").select("id").ilike("sku", likeEscape(sku)).eq("is_active", true).limit(1);
    if (data?.[0]) return data[0].id as string;
  }
  return null;
}
