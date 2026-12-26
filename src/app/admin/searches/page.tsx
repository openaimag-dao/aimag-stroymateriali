import Link from "next/link";
import { requireStaff } from "@/lib/staff";

type Row = { q: string; times: number; found: number; last_at: string };

export default async function AdminSearchesPage() {
  const { supabase } = await requireStaff();
  const fields = "q, times, found, last_at";
  const [missed, popular] = await Promise.all([
    supabase.from("search_log").select(fields).eq("found", 0).order("times", { ascending: false }).order("last_at", { ascending: false }).limit(100),
    supabase.from("search_log").select(fields).gt("found", 0).order("times", { ascending: false }).order("last_at", { ascending: false }).limit(50),
  ]);

  return (
    <>
      <h1 className="font-display text-[28px] font-semibold">Что искали на сайте</h1>
      {(missed.error || popular.error) && <p role="alert" className="rounded-lg bg-amber-50 p-4 text-amber-900">Не удалось загрузить запросы.</p>}
      <SearchTable title="Не нашли — стоит добавить в каталог" rows={(missed.data ?? []) as Row[]} empty="Пока все запросы что-то находили." />
      <SearchTable title="Частые запросы" rows={(popular.data ?? []) as Row[]} empty="Запросов пока нет." />
    </>
  );
}

function SearchTable({ title, rows, empty }: { title: string; rows: Row[]; empty: string }) {
  return (
    <section className="card flex flex-col gap-3 p-5">
      <h2 className="text-lg font-semibold">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-muted-foreground">{empty}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[15px]">
            <thead className="text-[13px] text-muted-foreground">
              <tr>
                <th className="py-1 pr-4 font-medium">Запрос</th>
                <th className="py-1 pr-4 font-medium">Раз</th>
                <th className="py-1 pr-4 font-medium">Нашлось</th>
                <th className="py-1 font-medium">Последний раз</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {rows.map((r) => (
                <tr key={r.q} className="border-t">
                  <td className="py-1.5 pr-4">
                    <Link href={`/catalog?q=${encodeURIComponent(r.q)}`} className="underline">{r.q}</Link>
                  </td>
                  <td className="py-1.5 pr-4">{r.times}</td>
                  <td className="py-1.5 pr-4">{r.found}</td>
                  <td className="py-1.5">{new Date(r.last_at).toLocaleDateString("ru-RU", { timeZone: "Asia/Almaty" })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
