import { createClient } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from "@/lib/supabase/env";

const LIMIT = 7;

type Raw = { id: string; name: string; unit: string; price_kzt: number | string };

/** Подсказки под строкой поиска: та же публичная функция, что и страница поиска. */
export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 100);
  if (q.length < 2 || !isSupabaseConfigured()) return Response.json({ items: [] });
  const supabase = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
  const { data, error } = await supabase.rpc("catalog_search_public", { p_q: q });
  if (error) return Response.json({ items: [] }, { status: 500 });
  const items = ((data ?? []) as Raw[])
    .slice(0, LIMIT)
    .map((p) => ({ id: p.id, name: p.name, unit: p.unit, priceKzt: Number(p.price_kzt) }));
  return Response.json({ items }, { headers: { "Cache-Control": "public, max-age=60, s-maxage=600" } });
}
