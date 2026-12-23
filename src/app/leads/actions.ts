"use server";

import { after } from "next/server";
import { z } from "zod";
import { notifyStaffAboutLead, type Lead } from "@/lib/notifications";
import { getSupabase } from "@/lib/supabase/server";

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().max(30),
  comment: z.string().trim().max(1000),
  items: z.array(z.object({ productId: z.string().uuid(), qty: z.number().positive().max(1_000_000).optional() })).max(100),
});

const errors: Record<string, string> = {
  bad_name: "Напишите, как к вам обращаться.",
  bad_phone: "Проверьте номер телефона: нужен полный номер, например +7 701 234 56 78.",
  too_many: "Заявка уже принята. Если срочно — позвоните или напишите в WhatsApp.",
};

export async function sendLead(input: z.infer<typeof schema>): Promise<{ ok?: true; error?: string }> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { error: "Заполните имя и телефон." };
  const supabase = await getSupabase();
  if (!supabase) return { error: "Не удалось отправить. Напишите нам в WhatsApp." };
  const v = parsed.data;
  const { data, error } = await supabase.rpc("create_lead", {
    p_name: v.name,
    p_phone: v.phone,
    p_comment: v.comment,
    p_items: v.items.map((i) => ({ product_id: i.productId, qty: i.qty ?? null })),
  });
  if (error) return { error: errors[error.message] ?? "Не удалось отправить. Напишите нам в WhatsApp." };
  after(() => notifyStaffAboutLead({ ...(data as Lead), comment: v.comment }));
  return { ok: true };
}
