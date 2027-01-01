"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { formatTenge, isOnRequest, ON_REQUEST } from "@/lib/money";

type Item = { id: string; name: string; unit: string; priceKzt: number };

/** Поиск в шапке: подсказки при наборе, стрелки и Enter, запрос остаётся в поле. */
export function SearchBox() {
  // useSearchParams на статических страницах требует Suspense; пока он не готов — та же форма без подсказок
  return (
    <Suspense fallback={<SearchForm />}>
      <WithQuery />
    </Suspense>
  );
}

function WithQuery() {
  const path = usePathname();
  const q = useSearchParams().get("q") ?? "";
  // key: после перехода поле заново берёт запрос из адреса и подсказки закрываются
  return <SearchForm key={`${path}?${q}`} initial={path === "/catalog" ? q : ""} />;
}

function SearchForm({ initial = "" }: { initial?: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [open, setOpen] = useState(false);
  const [found, setFound] = useState<{ q: string; items: Item[] } | null>(null);
  const [active, setActive] = useState(-1);
  const q = value.trim();

  useEffect(() => {
    if (!open || q.length < 2) return;
    const abort = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/suggest?q=${encodeURIComponent(q)}`, { signal: abort.signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((res) => res && setFound({ q, items: res.items }))
        .catch(() => {});
    }, 250);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [q, open]);

  const items = q.length >= 2 ? (found?.items ?? []) : [];
  const show = open && q.length >= 2 && found !== null;
  const all = `/catalog?q=${encodeURIComponent(q)}`;

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") return setOpen(false);
    if (!show || items.length === 0) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      // -1 — сама строка поиска
      setActive((a) => ((a + 1 + step + items.length + 1) % (items.length + 1)) - 1);
    } else if (e.key === "Enter" && items[active]) {
      e.preventDefault();
      setOpen(false);
      router.push(`/product/${items[active].id}`);
    }
  }

  return (
    <div
      className="relative min-w-0 flex-1"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <form action="/catalog" role="search" className="flex">
        <label htmlFor="q" className="sr-only">
          Поиск по каталогу
        </label>
        <input
          id="q"
          name="q"
          type="search"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setActive(-1);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          role="combobox"
          aria-expanded={show}
          aria-controls="q-list"
          aria-autocomplete="list"
          aria-activedescendant={show && items[active] ? `q-opt-${active}` : undefined}
          autoComplete="off"
          placeholder="Кабель ВВГ, минвата, профлист…"
          className="field rounded-r-none border-r-0"
        />
        <button type="submit" aria-label="Найти" className="flex h-11 w-[52px] shrink-0 items-center justify-center rounded-r-lg bg-steel-900 text-white">
          <Search className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>
      </form>
      {show && (
        // на телефоне список во всю ширину экрана, на компьютере — под строкой поиска
        <div className="fixed inset-x-2 z-50 mt-1 max-h-[60vh] overflow-y-auto rounded-xl border bg-white shadow-2xl md:absolute md:inset-x-auto md:left-0 md:w-[max(100%,440px)]">
          <ul id="q-list" role="listbox" aria-label="Подсказки">
            {items.map((p, i) => (
              <li key={p.id} id={`q-opt-${i}`} role="option" aria-selected={i === active}>
                <Link
                  href={`/product/${p.id}`}
                  tabIndex={-1}
                  onClick={() => setOpen(false)}
                  className={`flex min-h-12 items-center justify-between gap-3 border-b px-4 py-2 text-[15px] hover:bg-steel-50 ${i === active ? "bg-steel-100" : ""}`}
                >
                  <span className="leading-snug">{p.name}</span>
                  <span className="shrink-0 whitespace-nowrap text-[14px] font-semibold tabular-nums">
                    {isOnRequest(p.priceKzt) ? ON_REQUEST : `${formatTenge(p.priceKzt)}/${p.unit}`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href={all} onClick={() => setOpen(false)} className="flex min-h-12 items-center px-4 text-[15px] font-semibold underline-offset-4 hover:underline">
            {items.length > 0 ? "Все результаты →" : found?.q === q ? "Ничего не нашлось — спросить у нас →" : "Ищем…"}
          </Link>
        </div>
      )}
    </div>
  );
}
