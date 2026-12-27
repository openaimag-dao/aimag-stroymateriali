import type { ReactNode } from "react";
import Image from "next/image";
import { artColor, artKind, isSamplePhoto, productImageUrl, type ArtKind } from "@/lib/product-art";

const D = "#2c3849"; // steel-800
const M = "#9caebf"; // steel-300
const L = "#e4e9f0"; // steel-100
const Y = "#ffb300"; // signal

/** Рисунки в поле 120×90. `c` — цвет металла (RAL) для кровли и крепежа. */
const art: Record<ArtKind, (c: string) => ReactNode> = {
  screw: (c) => (<g>{[28, 60, 92].map((x, i) => (<g key={x} transform={`translate(${x} ${18 + (i % 2) * 6})`}><rect x="-11" width="22" height="9" rx="2" fill={c} /><path d="M-4 9H4V48L0 60L-4 48Z" fill={M} /><path d="M-6 18l12 4M-6 27l12 4M-6 36l12 4M-6 45l12 4" stroke={D} strokeWidth="1.6" /></g>))}</g>),
  membrane: () => (<g><ellipse cx="34" cy="45" rx="12" ry="26" fill={M} /><path d="M34 19H92V71H34Z" fill={D} /><ellipse cx="92" cy="45" rx="12" ry="26" fill={L} /><ellipse cx="92" cy="45" rx="4" ry="8" fill={D} /><rect x="50" y="19" width="22" height="52" fill={Y} /></g>),
  siding: () => (<g>{[14, 30, 46, 62].map((y) => (<g key={y}><path d={`M14 ${y}H106V${y + 13}H14Z`} fill={L} /><path d={`M14 ${y + 13}H106`} stroke={M} strokeWidth="3" /></g>))}<rect x="14" y="14" width="7" height="61" fill={Y} /></g>),
  bracket: () => (<g fill={M}><path d="M34 14H48V62H94V76H34Z" /><circle cx="41" cy="26" r="3.5" fill={D} /><circle cx="41" cy="46" r="3.5" fill={D} /><circle cx="66" cy="69" r="3.5" fill={D} /><circle cx="82" cy="69" r="3.5" fill={D} /></g>),
  profile: () => (<g>{[0, 1, 2].map((i) => (<g key={i} transform={`translate(${i * 14} ${i * 13})`}><path d="M16 26L70 12V20L16 34Z" fill={M} /><path d="M16 34L70 20L78 24L24 38Z" fill={L} /><path d="M24 38L78 24V30L24 44Z" fill={D} opacity=".55" /></g>))}</g>),
  drywall: () => (<g><path d="M26 20L86 10V68L26 80Z" fill={L} stroke={M} strokeWidth="2" /><path d="M86 10L96 15V73L86 68Z" fill={M} /><path d="M26 20L86 10" stroke={Y} strokeWidth="4" /></g>),
  bag: () => (<g><path d="M36 14H84L80 22L86 78H34L40 22Z" fill={L} stroke={M} strokeWidth="2" /><rect x="39" y="34" width="42" height="24" fill={D} /><rect x="45" y="41" width="30" height="4" fill={Y} /><rect x="49" y="49" width="22" height="3" fill={M} /></g>),
  rebar: () => (<g>{[22, 40, 58].map((y) => (<g key={y}><rect x="12" y={y} width="92" height="10" rx="5" fill={D} />{[24, 38, 52, 66, 80, 94].map((x) => (<path key={x} d={`M${x} ${y}l-6 10`} stroke={M} strokeWidth="2.5" />))}<circle cx="104" cy={y + 5} r="5" fill={Y} /></g>))}</g>),
  insulation: () => (<g>{[52, 36, 20].map((y, i) => (<g key={y}><path d={`M20 ${y}H88V${y + 18}H20Z`} fill={i === 2 ? Y : "#ffd166"} stroke="#b87500" strokeWidth="1.5" /><path d={`M88 ${y}L100 ${y - 8}V${y + 10}L88 ${y + 18}Z`} fill="#e69800" /></g>))}<path d="M20 20L32 12H100L88 20Z" fill="#fff0c2" /></g>),
  cable: () => (<g fill="none"><ellipse cx="56" cy="48" rx="34" ry="28" stroke={D} strokeWidth="9" /><ellipse cx="56" cy="48" rx="22" ry="17" stroke={D} strokeWidth="7" /><path d="M86 34Q102 22 104 12" stroke={D} strokeWidth="7" /><path d="M103 14l3-8M100 13l-3-8M106 17l7-5" stroke={Y} strokeWidth="3" /></g>),
  valve: () => (<g><rect x="18" y="46" width="84" height="20" rx="4" fill="#c8a24a" /><rect x="44" y="40" width="32" height="32" rx="10" fill="#b08a34" /><rect x="56" y="24" width="8" height="18" fill={M} /><path d="M38 18H90V28H38Z" fill="#c0392b" /></g>),
  fitting: () => (<g fill={L} stroke={M} strokeWidth="2.5"><path d="M30 24H56V50H92V76H44Q30 76 30 62Z" /><rect x="26" y="14" width="34" height="14" rx="3" /><rect x="88" y="46" width="14" height="34" rx="3" /></g>),
  pipe: () => (<g>{[24, 46].map((y, i) => (<g key={y}><rect x={16 + i * 8} y={y} width="80" height="18" fill={L} stroke={M} strokeWidth="2" /><ellipse cx={96 + i * 8} cy={y + 9} rx="5" ry="9" fill={D} /><path d={`M${22 + i * 8} ${y + 5}H${88 + i * 8}`} stroke={Y} strokeWidth="2.5" /></g>))}</g>),
  gutter: (c) => (<g stroke={D} strokeWidth="2" strokeLinejoin="round"><path d="M18 34H46Q46 58 32 58Q18 58 18 34Z" fill={D} /><path d="M32 58L90 46Q104 46 104 22L46 34Q46 58 32 58Z" fill={c} /><path d="M18 34L76 22H104L46 34Z" fill={M} /></g>),
  ridge: (c) => (<g stroke={D} strokeWidth="1.5"><path d="M10 62L44 24L66 46L34 76Z" fill={c} /><path d="M44 24L86 14L108 36L66 46Z" fill={c} opacity=".75" /></g>),
  tile: (c) => (<g stroke="#fff" strokeOpacity=".45" strokeWidth="2" fill="none"><path d="M16 16H104V76H16Z" fill={c} stroke={D} strokeOpacity="1" strokeWidth="1.5" />{[34, 52, 68].map((y) => (<path key={y} d={`M16 ${y}q11-9 22 0t22 0t22 0t22 0`} />))}{[38, 60, 82].map((x) => (<path key={x} d={`M${x} 16V76`} strokeOpacity=".2" />))}</g>),
  sheet: (c) => (<g><path d="M14 20H104V74H14Z" fill={c} stroke={D} strokeWidth="1.5" />{[26, 46, 66, 86].map((x) => (<g key={x}><rect x={x} y="20" width="9" height="54" fill="#fff" opacity=".22" /><rect x={x + 9} y="20" width="3" height="54" fill="#000" opacity=".25" /></g>))}</g>),
  tube: () => (<g><rect x="44" y="30" width="32" height="50" rx="6" fill={D} /><rect x="44" y="42" width="32" height="22" fill={Y} /><rect x="50" y="20" width="20" height="10" rx="3" fill={M} /><path d="M60 20V12H86" stroke="#c0392b" strokeWidth="5" fill="none" /></g>),
  bucket: () => (<g><path d="M32 30H88L82 78H38Z" fill={L} stroke={M} strokeWidth="2" /><ellipse cx="60" cy="30" rx="28" ry="7" fill={M} /><path d="M32 30Q60-8 88 30" fill="none" stroke={D} strokeWidth="3" /><path d="M36 46H84L82 62H38Z" fill={Y} /></g>),
  disc: () => (<g><circle cx="60" cy="45" r="34" fill={D} /><circle cx="60" cy="45" r="22" fill={M} /><circle cx="60" cy="45" r="7" fill="#fff" /><path d="M60 11v10M60 69v10M26 45h10M84 45h10" stroke={Y} strokeWidth="4" /></g>),
  mixer: () => (<g><path d="M40 22L84 14L92 48Q82 66 58 62Z" fill={Y} stroke={D} strokeWidth="2.5" /><ellipse cx="62" cy="18" rx="22" ry="7" fill={D} transform="rotate(-10 62 18)" /><path d="M48 76L62 58L80 76M30 76H90" fill="none" stroke={D} strokeWidth="5" /><circle cx="32" cy="76" r="7" fill={M} /></g>),
  barrow: () => (<g><path d="M24 24H96L82 56H42Z" fill={Y} stroke={D} strokeWidth="2.5" /><path d="M42 56L34 74M82 56L106 68M24 24L12 18" stroke={D} strokeWidth="5" fill="none" /><circle cx="74" cy="70" r="11" fill={D} /><circle cx="74" cy="70" r="4" fill={M} /></g>),
  gloves: () => (<g fill={L} stroke={M} strokeWidth="2"><path d="M40 76V46L30 36Q28 30 34 30L42 38V18Q46 12 50 18V34V14Q54 8 58 14V34V16Q62 10 66 16V36V22Q70 18 73 24V54Q72 66 66 70V76Z" /><rect x="40" y="70" width="26" height="12" fill={Y} stroke="none" /></g>),
  helmet: () => (<g><path d="M28 58Q28 22 60 22Q92 22 92 58Z" fill={Y} /><rect x="54" y="18" width="12" height="22" rx="4" fill="#e69800" /><rect x="18" y="56" width="84" height="10" rx="5" fill="#e69800" /></g>),
  vest: () => (<g><path d="M38 14L50 12L60 34L70 12L82 14L92 34L86 40V80H34V40L28 34Z" fill={Y} /><path d="M34 54H86M34 66H86" stroke={L} strokeWidth="6" /><path d="M60 34V80" stroke={D} strokeWidth="2" /></g>),
  ruler: () => (<g><rect x="14" y="52" width="92" height="20" rx="3" fill={Y} /><rect x="48" y="56" width="24" height="12" rx="6" fill="#fff" stroke={D} strokeWidth="1.5" /><circle cx="58" cy="62" r="3.5" fill="#7ccf9b" /><rect x="34" y="14" width="34" height="30" rx="8" fill={D} /><circle cx="51" cy="29" r="8" fill={M} /><path d="M68 40H92" stroke={Y} strokeWidth="5" /></g>),
  tool: () => (<g><path d="M26 24H82Q92 24 92 34V46H58L54 50H26Z" fill={D} /><rect x="92" y="32" width="16" height="7" fill={M} /><path d="M38 48H58L54 72H36Z" fill={D} /><rect x="30" y="68" width="32" height="14" rx="3" fill={Y} /><rect x="26" y="28" width="30" height="8" fill={Y} /></g>),
  box: () => (<g><path d="M30 32L60 20L90 32V66L60 78L30 66Z" fill={L} stroke={M} strokeWidth="2" /><path d="M30 32L60 44L90 32M60 44V78" fill="none" stroke={M} strokeWidth="2" /><path d="M45 26L75 38V48" fill="none" stroke={Y} strokeWidth="5" /></g>),
};

/** sizes — ширина картинки на экране, чтобы фото для примера грузилось уменьшенным. */
type Props = { name: string; path?: string | null; className?: string; sizes?: string };

/** Фото товара; пока фото нет — своя иллюстрация по типу товара. */
export function ProductImage({ name, path, className = "", sizes = "(max-width: 640px) 100vw, 420px" }: Props) {
  const url = productImageUrl(path);
  if (url && isSamplePhoto(path)) {
    return (
      <span className={`relative block shrink-0 overflow-hidden bg-steel-50 ${className}`}>
        <Image src={url} alt="" fill sizes={sizes} className="object-cover" />
        <span className="absolute inset-x-0 bottom-0 bg-black/55 text-center text-[10px] leading-4 text-white">фото для примера</span>
      </span>
    );
  }
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt={name} loading="lazy" decoding="async" className={`bg-white object-contain ${className}`} />;
  }
  return (
    <svg viewBox="0 0 120 90" className={`bg-steel-50 ${className}`} aria-hidden="true">
      {art[artKind(name)](artColor(name) ?? "#4d6580")}
    </svg>
  );
}
