"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import { CategoryIcon } from "@/components/catalog/category-icon";
import type { MenuSection } from "@/lib/catalog-menu-build";

/**
 * Кнопка «Каталог» с меню разделов. На широком экране: разделы слева, подразделы справа;
 * на телефоне — список с раскрытием. Без JavaScript кнопка просто ведёт в каталог.
 */
export function CatalogMenu({ sections }: { sections: MenuSection[] }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(sections[0]?.slug ?? "");
  const [expanded, setExpanded] = useState<string | null>(null);
  const pathname = usePathname();
  const buttonRef = useRef<HTMLAnchorElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // меню, открытое наведением, не забирает фокус и не блокирует прокрутку
  const [byHover, setByHover] = useState(false);
  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
  };
  const show = (hover: boolean) => {
    // меню открывается сразу под кнопкой и поиском, где бы ни была прокручена страница
    setTop(Math.max((buttonRef.current?.getBoundingClientRect().bottom ?? 0) + 4, 0));
    setByHover(hover);
    setOpen(true);
  };
  // наведение мышью (на телефоне не срабатывает); задержки, чтобы меню не мигало при проходе курсора мимо
  const enter = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    cancel();
    if (!open) timer.current = setTimeout(() => show(true), 120);
  };
  const leave = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    cancel();
    timer.current = setTimeout(() => setOpen(false), 300);
  };
  const close = () => {
    cancel();
    setOpen(false);
  };

  useEffect(() => {
    cancel();
    setOpen(false);
  }, [pathname]);
  useEffect(() => cancel, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    const overflow = document.body.style.overflow;
    if (!byHover) document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    if (!byHover) panelRef.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, byHover]);

  const current = sections.find((s) => s.slug === active) ?? sections[0];

  return (
    <>
      <Link
        ref={buttonRef}
        href="/catalog"
        role="button"
        aria-expanded={open}
        aria-controls="catalog-menu"
        onPointerEnter={enter}
        onPointerLeave={leave}
        onClick={(e) => {
          e.preventDefault();
          cancel();
          // щелчок по уже открытому наведением меню закрепляет его, а не закрывает
          if (open && !byHover) setOpen(false);
          else show(false);
        }}
        className="btn-dark shrink-0 gap-2 px-3 sm:px-3.5"
      >
        {open ? <X className="h-[18px] w-[18px]" aria-hidden="true" /> : <Menu className="h-[18px] w-[18px]" aria-hidden="true" />}
        <span className="sr-only sm:not-sr-only">Каталог</span>
      </Link>

      {open && (
        <div className="fixed inset-x-0 bottom-0 z-50" style={{ top }}>
          <button type="button" tabIndex={-1} aria-label="Закрыть меню" onClick={close} onPointerEnter={leave} className="absolute inset-0 h-full w-full cursor-default bg-steel-900/40" />
          <div
            id="catalog-menu"
            ref={panelRef}
            tabIndex={-1}
            onPointerEnter={cancel}
            onPointerLeave={leave}
            className="relative mx-auto flex h-full max-w-[1280px] overflow-hidden bg-white outline-none md:h-auto md:max-h-full md:rounded-b-xl md:shadow-xl"
          >
            {/* телефон: список с раскрытием */}
            <ul className="w-full overflow-y-auto pb-24 md:hidden">
              {sections.map((s) => (
                <li key={s.slug} className="border-b">
                  <button
                    type="button"
                    aria-expanded={expanded === s.slug}
                    onClick={() => setExpanded(expanded === s.slug ? null : s.slug)}
                    className="flex min-h-14 w-full items-center gap-3 px-5 text-left text-[16px] font-semibold"
                  >
                    <CategoryIcon name={s.icon} className="h-5 w-5 shrink-0 text-signal-800" />
                    <span className="flex-1">{s.name}</span>
                    <ChevronDown className={`h-5 w-5 shrink-0 text-steel-400 transition ${expanded === s.slug ? "rotate-180" : ""}`} aria-hidden="true" />
                  </button>
                  {expanded === s.slug && (
                    <ul className="bg-steel-50 pb-2">
                      <li>
                        <Link href={`/catalog/${s.slug}`} onClick={close} className="flex min-h-11 items-center pl-[52px] pr-5 text-[15px] font-semibold underline underline-offset-4">
                          Все товары раздела
                        </Link>
                      </li>
                      {s.links.map((l) => (
                        <li key={l.href}>
                          <Link href={l.href} onClick={close} className="flex min-h-11 items-center py-1.5 pl-[52px] pr-5 text-[15px]">
                            {l.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>

            {/* широкий экран: разделы слева, подразделы справа */}
            <ul className="hidden w-[320px] shrink-0 overflow-y-auto border-r bg-steel-50 py-2 md:block">
              {sections.map((s) => (
                <li key={s.slug}>
                  <Link
                    href={`/catalog/${s.slug}`}
                    onClick={close}
                    onMouseEnter={() => setActive(s.slug)}
                    onFocus={() => setActive(s.slug)}
                    className={`flex min-h-11 items-center gap-3 px-5 py-1.5 text-[15px] ${current?.slug === s.slug ? "bg-white font-semibold" : ""}`}
                  >
                    <CategoryIcon name={s.icon} className="h-5 w-5 shrink-0 text-signal-800" />
                    {s.name}
                  </Link>
                </li>
              ))}
            </ul>
            {current && (
              <div className="hidden min-w-0 flex-1 overflow-y-auto p-7 md:block">
                <Link href={`/catalog/${current.slug}`} onClick={close} className="font-display text-2xl font-semibold underline-offset-4 hover:underline">
                  {current.name} →
                </Link>
                {current.links.length > 0 ? (
                  <ul className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-x-6">
                    {current.links.map((l) => (
                      <li key={l.href}>
                        <Link href={l.href} onClick={close} className="flex min-h-10 items-center py-1 text-[15px] hover:text-signal-800 hover:underline">
                          {l.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 text-muted-foreground">{current.items}</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
