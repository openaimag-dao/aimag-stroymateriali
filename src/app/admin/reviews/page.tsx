import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/staff";
import { formatDocDate } from "@/lib/documents";
import { Stars } from "@/components/reviews/stars";

const labels: Record<string, { label: string; cls: string }> = {
  pending: { label: "Ждёт проверки", cls: "bg-amber-50 text-amber-900" },
  approved: { label: "Опубликован", cls: "bg-emerald-50 text-emerald-800" },
  rejected: { label: "Скрыт", cls: "bg-steel-50 text-steel-500" },
};

type Row = { id: string; author_name: string; rating: number; body: string; status: string; created_at: string };

async function moderate(reviewId: string, status: "approved" | "rejected" | "pending") {
  "use server";
  const { supabase } = await requireStaff();
  await supabase.rpc("staff_moderate_review", { p_review_id: reviewId, p_status: status });
  revalidatePath("/admin/reviews");
  revalidatePath("/about");
}

export default async function AdminReviewsPage() {
  const { supabase } = await requireStaff();
  const { data, error } = await supabase
    .from("reviews")
    .select("id, author_name, rating, body, status, created_at")
    .order("status", { ascending: false }) // pending → rejected → approved
    .order("created_at", { ascending: false })
    .limit(200);
  const rows = (data ?? []) as Row[];

  return (
    <>
      <h1 className="font-display text-[28px] font-semibold">Отзывы</h1>
      <p className="text-sm text-steel-500">
        Покупатели оставляют отзыв в кабинете после доставки заказа. На страницу «О компании» попадают только опубликованные.
      </p>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error.message}</p>}
      {rows.length === 0 && !error && <p className="card p-6 text-steel-500">Отзывов пока нет.</p>}
      <ul className="flex flex-col gap-3">
        {rows.map((r) => (
          <li key={r.id} className="card flex flex-col gap-2.5 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="font-semibold">{r.author_name}</span>
                <Stars rating={r.rating} />
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${labels[r.status]?.cls ?? ""}`}>
                {labels[r.status]?.label ?? r.status}
              </span>
            </div>
            <p className="whitespace-pre-line text-[15px]">{r.body}</p>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span className="text-steel-500">{formatDocDate(r.created_at.slice(0, 10))}</span>
              {r.status !== "approved" && (
                <form action={moderate.bind(null, r.id, "approved")}>
                  <button type="submit" className="btn-signal h-9 px-3 text-sm">Опубликовать</button>
                </form>
              )}
              {r.status !== "rejected" && (
                <form action={moderate.bind(null, r.id, "rejected")}>
                  <button type="submit" className="btn-outline h-9 px-3 text-sm">Скрыть</button>
                </form>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
