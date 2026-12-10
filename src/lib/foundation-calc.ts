/**
 * Калькулятор фундамента: ленточный или плита → бетон (м³), цемент для замеса на месте,
 * щебень и песок, арматура по типовой схеме армирования. Чистая логика без сети — проверяется тестами.
 * Нормы — ориентировочные (СП 63.13330, типовые пропорции для цемента М500); проект важнее.
 */
import type { CalcLineProduct, CalcLineView } from "@/components/calc/calc-ui";

export type FoundationType = "strip" | "slab";
export type ConcreteGrade = "M200" | "M250" | "M300";
export type BarDiameter = 8 | 10 | 12 | 14 | 16;

export const FOUNDATION_SKUS = {
  cement: "MKT-CEM-M500-50",
  bar8: "MKT-ARM-A500C-8",
  bar10: "MKT-ARM-A500C-10",
  bar12: "MKT-ARM-A500C-12",
  bar14: "MKT-ARM-A500C-14",
  bar16: "MKT-ARM-A500C-16",
} as const;
export type FoundationProducts = Partial<Record<keyof typeof FOUNDATION_SKUS, CalcLineProduct>>;

export type FoundationInput = {
  type: FoundationType;
  /** лента: общая длина (периметр + внутренние стены), м; плита: длина, м */
  length: number;
  /** лента: ширина ленты, м; плита: ширина плиты, м */
  width: number;
  /** лента: высота ленты, м; плита: толщина, м */
  height: number;
  grade: ConcreteGrade;
  /** продольная (рабочая) арматура */
  bar: BarDiameter;
  /** считать цемент, щебень и песок для замеса на месте (иначе — готовый бетон) */
  selfMix: boolean;
};

/** Масса 1 м арматуры, кг (ГОСТ 34028). */
export const BAR_KG_PER_M: Record<BarDiameter, number> = { 8: 0.395, 10: 0.617, 12: 0.888, 14: 1.21, 16: 1.58 };
/** Цемент М500 на 1 м³ бетона, кг. */
export const CEMENT_KG_PER_M3: Record<ConcreteGrade, number> = { M200: 250, M250: 290, M300: 330 };
export const CEMENT_BAG_KG = 50;
export const SAND_M3_PER_M3 = 0.5;
export const GRAVEL_M3_PER_M3 = 0.85;
export const CONCRETE_RESERVE = 0.05;
export const LAP = 0.1; // нахлёст и обрезки арматуры
export const COVER = 0.05; // защитный слой бетона
export const CLAMP_STEP = 0.5; // хомуты ленты
export const SLAB_STEP = 0.2; // ячейка сеток плиты
export const SUPPORT_STEP = 0.6; // вертикальные связи плиты
export const WIRE_KG_PER_T = 10; // вязальная проволока на 1 т арматуры

export const FOUNDATION_LIMITS = {
  strip: { length: [2, 500], width: [0.2, 1.2], height: [0.3, 3] },
  slab: { length: [2, 60], width: [2, 60], height: [0.15, 0.6] },
} as const;

const fmt = (n: number, d = 2) => (Math.round(n * 10 ** d) / 10 ** d).toLocaleString("ru-RU");
/** Округление вверх с шагом step без хвостов плавающей точки (24 × 1,05 = 25,200000000000003). */
const ceilTo = (x: number, step = 1) => Math.ceil(Math.round((x / step) * 1e6) / 1e6) * step;
/** Тонны с округлением вверх до 0,01 т. */
const tons = (kg: number) => Math.round(ceilTo(kg / 1000, 0.01) * 100) / 100;
const ceil1 = (x: number) => Math.round(ceilTo(x, 0.1) * 10) / 10;

export function validateFoundation(i: FoundationInput): string | null {
  const lim = FOUNDATION_LIMITS[i.type];
  const names =
    i.type === "strip"
      ? { length: "Длина ленты", width: "Ширина ленты", height: "Высота ленты" }
      : { length: "Длина плиты", width: "Ширина плиты", height: "Толщина плиты" };
  for (const key of ["length", "width", "height"] as const) {
    const [min, max] = lim[key];
    const v = i[key];
    if (!Number.isFinite(v) || v < min || v > max) return `${names[key]}: от ${fmt(min)} до ${fmt(max)} м`;
  }
  return null;
}

type Rebar = { mainKg: number; mainBasis: string; auxKg: number; auxBasis: string };

/** Лента: 2 пояса по 2 стержня (при ширине от 0,5 м — по 3), хомуты Ø8 через 0,5 м. */
function stripRebar(i: FoundationInput): Rebar {
  const perBelt = i.width >= 0.5 ? 3 : 2;
  const bars = perBelt * 2;
  const mainM = i.length * bars * (1 + LAP);
  const clamps = Math.ceil(i.length / CLAMP_STEP) + 1;
  const clampM = 2 * (i.width - 2 * COVER + i.height - 2 * COVER) + 0.2; // + загибы
  const auxM = clamps * clampM;
  return {
    mainKg: mainM * BAR_KG_PER_M[i.bar],
    mainBasis: `${bars} стержня × ${fmt(i.length)} м + ${LAP * 100}% нахлёст = ${fmt(mainM, 0)} м × ${fmt(BAR_KG_PER_M[i.bar], 3)} кг/м`,
    auxKg: auxM * BAR_KG_PER_M[8],
    auxBasis: `хомуты через ${fmt(CLAMP_STEP)} м: ${clamps} шт × ${fmt(clampM)} м = ${fmt(auxM, 0)} м × ${fmt(BAR_KG_PER_M[8], 3)} кг/м`,
  };
}

/** Плита: две сетки с ячейкой 200 мм в обе стороны, вертикальные связи Ø10 через 0,6 м. */
function slabRebar(i: FoundationInput): Rebar {
  const L = i.length - 2 * COVER;
  const W = i.width - 2 * COVER;
  const alongL = Math.ceil(W / SLAB_STEP) + 1;
  const alongW = Math.ceil(L / SLAB_STEP) + 1;
  const mainM = 2 * (alongL * L + alongW * W) * (1 + LAP);
  const supports = (Math.ceil(L / SUPPORT_STEP) + 1) * (Math.ceil(W / SUPPORT_STEP) + 1);
  const supportM = i.height - 2 * COVER + 0.2;
  const auxM = supports * supportM;
  return {
    mainKg: mainM * BAR_KG_PER_M[i.bar],
    mainBasis: `2 сетки ${fmt(SLAB_STEP * 1000, 0)}×${fmt(SLAB_STEP * 1000, 0)} мм: ${fmt(mainM, 0)} м с нахлёстом × ${fmt(BAR_KG_PER_M[i.bar], 3)} кг/м`,
    auxKg: auxM * BAR_KG_PER_M[10],
    auxBasis: `вертикальные связи через ${fmt(SUPPORT_STEP)} м: ${supports} шт × ${fmt(supportM)} м × ${fmt(BAR_KG_PER_M[10], 3)} кг/м`,
  };
}

export function calcFoundation(i: FoundationInput, p: FoundationProducts) {
  const volume = Math.round(i.length * i.width * i.height * 100) / 100;
  const concrete = volume * (1 + CONCRETE_RESERVE);
  const lines: CalcLineView[] = [];
  const warnings: string[] = [];
  const gradeLabel = i.grade.replace("M", "М");

  if (i.selfMix) {
    const cementKg = concrete * CEMENT_KG_PER_M3[i.grade];
    lines.push({
      key: "cement",
      title: "Цемент М500",
      basis: `${fmt(concrete)} м³ бетона ${gradeLabel} × ${CEMENT_KG_PER_M3[i.grade]} кг = ${fmt(cementKg, 0)} кг, мешок ${CEMENT_BAG_KG} кг`,
      qty: ceilTo(cementKg / CEMENT_BAG_KG),
      product: p.cement ?? null,
    });
    lines.push({
      key: "gravel",
      title: `Щебень фр. 5–20, ${fmt(concrete * GRAVEL_M3_PER_M3, 1)} м³`,
      basis: `${GRAVEL_M3_PER_M3.toLocaleString("ru-RU")} м³ на 1 м³ бетона`,
      qty: ceil1(concrete * GRAVEL_M3_PER_M3),
      product: null,
    });
    lines.push({
      key: "sand",
      title: `Песок строительный, ${fmt(concrete * SAND_M3_PER_M3, 1)} м³`,
      basis: `${SAND_M3_PER_M3.toLocaleString("ru-RU")} м³ на 1 м³ бетона`,
      qty: ceil1(concrete * SAND_M3_PER_M3),
      product: null,
    });
  } else {
    lines.push({
      key: "concrete",
      title: `Бетон ${gradeLabel} с доставкой миксером, ${fmt(concrete, 1)} м³`,
      basis: `${fmt(volume)} м³ + ${CONCRETE_RESERVE * 100}% запас`,
      qty: ceil1(concrete),
      product: null,
    });
  }

  const r = i.type === "strip" ? stripRebar(i) : slabRebar(i);
  const mainKey = `bar${i.bar}` as keyof FoundationProducts;
  const auxD: BarDiameter = i.type === "strip" ? 8 : 10;
  const auxKey = `bar${auxD}` as keyof FoundationProducts;
  const sameBar = mainKey === auxKey;

  lines.push({
    key: "bar-main",
    title: `Арматура А500С ${i.bar} мм`,
    basis: sameBar ? `${r.mainBasis}; ${r.auxBasis}` : r.mainBasis,
    qty: tons(sameBar ? r.mainKg + r.auxKg : r.mainKg),
    product: p[mainKey] ?? null,
  });
  if (!sameBar) {
    lines.push({
      key: "bar-aux",
      title: `Арматура А500С ${auxD} мм`,
      basis: r.auxBasis,
      qty: tons(r.auxKg),
      product: p[auxKey] ?? null,
    });
  }
  const rebarT = (r.mainKg + r.auxKg) / 1000;
  lines.push({
    key: "wire",
    title: `Проволока вязальная, ${fmt(ceilTo(rebarT * WIRE_KG_PER_T), 0)} кг`,
    basis: `${WIRE_KG_PER_T} кг на 1 т арматуры`,
    qty: ceilTo(rebarT * WIRE_KG_PER_T),
    product: null,
  });

  if (i.type === "strip" && i.height > i.width * 4) warnings.push("Лента выше 4 ширин — проверьте сечение у проектировщика.");
  if (i.type === "slab" && i.bar < 12) warnings.push("Для плиты фундамента обычно берут арматуру не тоньше 12 мм.");
  if (i.type === "strip" && i.bar < 10) warnings.push("Для рабочей арматуры ленты обычно берут 10–14 мм.");

  return { volume, concrete: Math.round(concrete * 100) / 100, rebarT: Math.round(rebarT * 100) / 100, lines, warnings };
}
