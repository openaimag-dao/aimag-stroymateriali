import "server-only";
import { headers } from "next/headers";
import { after } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from "@/lib/supabase/env";

/** Записывает поисковый запрос после ответа страницы. Роботов не считаем; ошибки записи не мешают поиску. */
export async function logSearch(q: string, found: number): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const agent = (await headers()).get("user-agent") ?? "";
  if (!agent || /bot|crawl|spider|preview|headless/i.test(agent)) return;
  after(async () => {
    const supabase = createClient(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
    const { error } = await supabase.rpc("log_search", { p_q: q, p_found: found });
    if (error) console.error("log_search", error.message);
  });
}
