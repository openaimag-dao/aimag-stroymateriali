import Link from "next/link";
import { waLink } from "@/lib/whatsapp";
import { requireStaff } from "@/lib/staff";
import { markLead } from "./actions";

type Item = { product_id: string; name: string; unit: string; qty: number | null };
type Row = { id: string; created_at: string; name: string; phone: string; comment: string | null; items: Item[]; done: boolean };

export default async function AdminLeadsPage() {
  const { supabase } = await requireStaff();
  const { data, error } = await supabase
    .from("leads")
    .select("id, created_at, name, phone, comment, items, done")
    .order("done")
    .order("created_at", { ascending: false })
    .limit(100);
  const rows = (data ?? []) as Row[];

  return (
    <>
      <h1 className="font-display text-[28px] font-semibold">Заявки на звонок</h1>
      {error && <p role="alert" className="rounded-lg bg-amber-50 p-4 text-amber-900">Не удалось загрузить заявки.</p>}
      {!error && rows.length === 0 && <p className="card p-6 text-muted-foreground">Заявок пока нет.</p>}
      {rows.map((r) => (
        <article key={r.id} className={`card flex flex-col gap-2 p-5 ${r.done ? "opacity-60" : ""}`}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold">{r.name}</h2>
            <time className="text-[13px] text-muted-foreground">{new Date(r.created_at).toLocaleString("ru-RU", { timeZone: "Asia/Almaty" })}</time>
          </div>
          <div className="flex flex-wrap gap-4">
            <a href={`tel:+${r.phone}`} className="font-semibold underline">+{r.phone}</a>
            <a href={waLink().replace(/wa\.me\/\d+/, `wa.me/${r.phone.replace(/^8(?=\d{10}$)/, "7")}`)} target="_blank" rel="noopener" className="underline">
              WhatsApp
            </a>
          </div>
          {r.comment && <p className="whitespace-pre-wrap text-sm">{r.comment}</p>}
          {r.items.length > 0 && (
            <ul className="list-disc pl-5 text-sm">
              {r.items.map((i) => (
                <li key={i.product_id}>
                  <Link href={`/product/${i.product_id}`} className="hover:underline">{i.name}</Link>{i.qty !== null && ` — ${i.qty} ${i.unit}`}
                </li>
              ))}
            </ul>
          )}
          <form action={markLead}>
            <input type="hidden" name="id" value={r.id} />
            <input type="hidden" name="done" value={r.done ? "0" : "1"} />
            <button className="btn-outline">{r.done ? "Вернуть в новые" : "Обработана"}</button>
          </form>
        </article>
      ))}
    </>
  );
}
