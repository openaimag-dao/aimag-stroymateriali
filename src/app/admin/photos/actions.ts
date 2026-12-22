"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/staff";

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** Загружает фото и ставит его товару или сразу всем вариантам его группы. */
export async function uploadProductPhoto(form: FormData) {
  const { supabase } = await requireStaff();
  const id = String(form.get("productId") ?? "");
  const groupId = String(form.get("groupId") ?? "");
  const file = form.get("photo");
  if (!/^[0-9a-f-]{36}$/i.test(id) || !(file instanceof File) || file.size === 0) redirect("/admin/photos?error=file");
  const ext = EXT[file.type];
  if (!ext || file.size > 3 * 1024 * 1024) redirect("/admin/photos?error=format");

  const path = `${id}/${Date.now()}.${ext}`;
  const up = await supabase.storage.from("product-images").upload(path, file, { contentType: file.type });
  if (up.error) redirect("/admin/photos?error=upload");

  const q = supabase.from("products").update({ image_path: path });
  const toGroup = form.get("wholeGroup") === "on" && /^[0-9a-f-]{36}$/i.test(groupId);
  const { error } = await (toGroup ? q.eq("group_id", groupId) : q.eq("id", id));
  if (error) redirect("/admin/photos?error=upload");

  revalidatePath("/admin/photos");
  redirect("/admin/photos?saved=1");
}
