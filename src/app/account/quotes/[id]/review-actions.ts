"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { getSupabase } from "@/lib/supabase/server";
import { notifyStaffAboutReview } from "@/lib/notifications";

export type ReviewState = { ok?: string; error?: string } | undefined;

const schema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  body: z.string().trim().min(10, "Напишите хотя бы пару слов — от 10 символов.").max(2000),
});

const errors: Record<string, string> = {
  order_not_delivered: "Отзыв можно оставить после доставки заказа.",
  already_reviewed: "По этому заказу отзыв уже есть — спасибо!",
  order_not_found: "Заказ не найден.",
  not_authenticated: "Войдите в кабинет, чтобы оставить отзыв.",
};

export async function submitReview(orderId: string, quoteId: string, _prev: ReviewState, form: FormData): Promise<ReviewState> {
  const parsed = schema.safeParse({ rating: form.get("rating"), body: form.get("body") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Поставьте оценку и напишите отзыв." };
  const supabase = await getSupabase();
  if (!supabase) return { error: "База не подключена." };

  const { data: id, error } = await supabase.rpc("submit_review", {
    p_order_id: orderId,
    p_rating: parsed.data.rating,
    p_body: parsed.data.body,
  });
  if (error || !id) {
    const code = Object.keys(errors).find((k) => error?.message.includes(k));
    return { error: code ? errors[code] : "Не удалось сохранить отзыв, попробуйте ещё раз." };
  }

  const { data: review } = await supabase.from("reviews").select("author_name").eq("id", id as string).maybeSingle();
  after(() => notifyStaffAboutReview({ authorName: review?.author_name ?? "Покупатель", rating: parsed.data.rating, body: parsed.data.body }));
  revalidatePath(`/account/quotes/${quoteId}`);
  return { ok: "Спасибо! Отзыв появится на сайте после проверки." };
}
