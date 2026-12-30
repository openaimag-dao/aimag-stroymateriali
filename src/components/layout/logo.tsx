import Link from "next/link";

/** Знак: глобус в тёмном квадрате. Те же линии — в icon.svg, apple-icon и картинке для ссылок. */
export function GlobeMark({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 64 64" className={className}>
      <rect width="64" height="64" rx="14" fill="#0E1622" />
      <g fill="none" stroke="#FFB300" strokeWidth="3.6">
        <circle cx="32" cy="32" r="21" />
        <ellipse cx="32" cy="32" rx="9.5" ry="21" />
        <path d="M11 32H53" />
      </g>
    </svg>
  );
}

export function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="AIMAG Стройматериалы — на главную">
      <GlobeMark className="h-10 w-10 shrink-0" />
      <span className="flex flex-col leading-none">
        <span className={`font-display text-[21px] font-bold tracking-tight ${dark ? "text-white" : "text-primary"}`}>AIMAG</span>
        <span className={`mt-1 hidden text-[9px] font-bold uppercase tracking-[0.14em] sm:block ${dark ? "text-steel-300" : "text-steel-500"}`}>
          Стройматериалы
        </span>
      </span>
    </Link>
  );
}
