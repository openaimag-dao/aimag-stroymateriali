"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { parsePriceInput } from "@/lib/price-input";
import { requireStaff } from "@/lib/staff";

const UUID = /^[0-9a-f-]{36}$/i;

/** Сохраняет только изменённые цены со страницы списка товаров. */
export async function savePrices(form: FormData) {
  const { supabase } = await requireStaff();
  let saved = 0;
  let bad = 0;
  let failed = 0;
  for (const [key, value] of form.entries()) {
    const id = key.slice(6);
    if (!key.startsWith("price.") || !UUID.test(id)) continue;
    // «was» — что было в поле при открытии: нетронутые строки не перезаписывают чужие изменения
    if (String(value).trim() === String(form.get(`was.${id}`) ?? "")) continue;
    const price = parsePriceInput(String(value));
    if (price === null) {
      bad++;
      continue;
    }
    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from("products")
      // price_locked: пересчёт по курсу не должен затирать цену, поставленную вручную
      .update({ price_kzt: price, price_locked: true, price_updated_at: now, updated_at: now })
      .eq("id", id)
      .select("id");
    if (error || !data?.length) {
      failed++;
      continue;
    }
    saved++;
    // оптовая цена не может быть дороже розничной; у товара «по запросу» опта нет
    const tiers = supabase.from("price_tiers").delete().eq("product_id", id);
    const { error: tierError } = await (price > 0 ? tiers.gte("price_kzt", price) : tiers);
    if (tierError) failed++;
  }
  if (saved) revalidatePath("/", "layout");

  const back = new URLSearchParams(String(form.get("back") ?? ""));
  back.set(
    "msg",
    [`Сохранено цен: ${saved}`, bad && `не распознано: ${bad}`, failed && `с ошибкой: ${failed}`].filter(Boolean).join(", "),
  );
  redirect(`/admin/products?${back}`);
}
