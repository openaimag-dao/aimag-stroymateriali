"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { getSupabase } from "@/lib/supabase/server";
import { documentErrorCode, documentErrorText } from "@/lib/documents";
import { emailQuoteToBuyer, notifyStaffAboutQuote } from "@/lib/notifications";
import { parseEstimate, type DeliveryEstimate } from "@/lib/delivery";

// Only ids and quantities come from the browser; prices are taken from the DB in create_quote.
const schema = z.object({
  items: z
    .array(z.object({ productId: z.string().uuid(), qty: z.number().positive().max(1_000_000) }))
    .min(1)
    .max(200),
  delivery: z.enum(["pickup", "city", "intercity"]),
  city: z.string().trim().max(120).optional(),
  address: z.string().trim().max(300).optional(),
  withInvoice: z.boolean(),
});

export type CheckoutInput = z.infer<typeof schema>;
export type CheckoutResult = { quoteId?: string; invoiceErrorCode?: string; error?: string };

export async function checkout(input: CheckoutInput): Promise<CheckoutResult> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { error: "Проверьте корзину: количество должно быть больше нуля." };

  const supabase = await getSupabase();
  if (!supabase) return { error: "База не подключена." };

  const v = parsed.data;
  const { data: quoteId, error } = await supabase.rpc("create_quote", {
    p_items: v.items.map((i) => ({ product_id: i.productId, qty: i.qty })),
    p_delivery_method: v.delivery,
    p_delivery_city: v.city || null,
    p_delivery_address: v.address || null,
  });
  if (error || !quoteId) return { error: documentErrorText(error?.message ?? "") };

  let invoiceErrorCode: string | undefined;
  if (v.withInvoice) {
    const { error: invErr } = await supabase.rpc("issue_invoice", { p_quote_id: quoteId });
    if (invErr) invoiceErrorCode = documentErrorCode(invErr.message);
  }

  // Письма — после ответа, чтобы покупатель не ждал PDF и почту.
  const { data: auth } = await supabase.auth.getUser();
  const id = quoteId as string;
  after(async () => {
    await emailQuoteToBuyer(id, [auth.user?.email]);
    await notifyStaffAboutQuote(id);
  });

  revalidatePath("/account");
  return { quoteId: quoteId as string, invoiceErrorCode };
}

export type CartPrice = { priceKzt: number; tiers: { minQty: number; priceKzt: number }[] };

/** Текущие цены и оптовые уровни для корзины; товара нет в ответе — он снят с продажи. null — не удалось проверить. */
export async function cartPrices(ids: string[]): Promise<Record<string, CartPrice> | null> {
  const parsed = z.array(z.string().uuid()).min(1).max(200).safeParse(ids);
  if (!parsed.success) return null;
  const supabase = await getSupabase();
  if (!supabase) return null;
  const rows = await Promise.all(parsed.data.map((id) => supabase.rpc("catalog_product_public", { p_id: id })));
  if (rows.some((r) => r.error)) return null;
  const out: Record<string, CartPrice> = {};
  rows.forEach((res, n) => {
    const r = (res.data as { price_kzt: number; tiers: { min_qty: number; price_kzt: number }[] | null }[] | null)?.[0];
    if (!r || Number(r.price_kzt) <= 0) return; // «по запросу» — в корзине как недоступный
    out[parsed.data[n]] = {
      priceKzt: Number(r.price_kzt),
      tiers: (r.tiers ?? []).map((t) => ({ minQty: Number(t.min_qty), priceKzt: Number(t.price_kzt) })),
    };
  });
  return out;
}

const estimateSchema = z
  .array(z.object({ productId: z.string().uuid(), qty: z.number().positive().max(1_000_000) }))
  .min(1)
  .max(200);

/** Вес заказа и стоимость доставки по городу; доступно и гостям (тарифы публичные). */
export async function estimateDelivery(items: { productId: string; qty: number }[]): Promise<DeliveryEstimate | null> {
  const parsed = estimateSchema.safeParse(items);
  if (!parsed.success) return null;
  const supabase = await getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("delivery_estimate", {
    p_items: parsed.data.map((i) => ({ product_id: i.productId, qty: i.qty })),
  });
  if (error) return null;
  return parseEstimate((Array.isArray(data) ? data[0] : data) as Record<string, unknown> | null);
}
