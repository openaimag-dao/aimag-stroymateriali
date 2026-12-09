import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase/server";

/**
 * Ежедневный запрос к базе (Vercel Cron, vercel.json): бесплатный Supabase ставит проект на паузу
 * после недели без запросов, и каталог на сайте пустеет. Ответ без данных — только статус.
 */
export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await getSupabase();
  if (!supabase) return NextResponse.json({ ok: false, reason: "not_configured" }, { status: 503 });
  const { error } = await supabase.rpc("catalog_product_ids");
  if (error) return NextResponse.json({ ok: false }, { status: 502 });
  return NextResponse.json({ ok: true });
}
