import Link from "next/link";
import { pageWindow } from "@/lib/paging";

export function Pagination({ base, page, pages }: { base: string; page: number; pages: number }) {
  if (pages <= 1) return null;
  const href = (n: number) => (n > 1 ? `${base}?page=${n}` : base);
  const cls = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border px-3 text-[15px] font-medium";
  const idle = `${cls} border-input bg-white hover:border-steel-400`;

  return (
    <nav aria-label="Страницы" className="flex flex-wrap items-center gap-2 pt-2">
      {page > 1 && <Link href={href(page - 1)} rel="prev" className={idle}>← Назад</Link>}
      {pageWindow(page, pages).map((n, i) =>
        n === 0 ? (
          <span key={`gap-${i}`} aria-hidden="true">…</span>
        ) : (
          <Link
            key={n}
            href={href(n)}
            aria-current={n === page ? "page" : undefined}
            className={n === page ? `${cls} border-steel-900 bg-steel-900 text-white` : idle}
          >
            {n}
          </Link>
        ),
      )}
      {page < pages && <Link href={href(page + 1)} rel="next" className={idle}>Дальше →</Link>}
    </nav>
  );
}
