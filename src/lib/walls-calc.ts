/**
 * Калькулятор стен: обшивка гипсокартоном по каркасу, штукатурка, грунтовка.
 * Нормы — типовые Knauf (обшивка С 623, Ротбанд, Ceresit CT 17); точный раскрой делает менеджер в КП.
 * Чистая логика без сети и React — проверяется тестами.
 */
import type { CalcLineProduct, CalcLineView } from "@/components/calc/calc-ui";

export const WALL_SKUS = {
  gkl: "MKT-GKL-KNAUF-12.5",
  gklv: "MKT-GKLV-KNAUF-12.5",
  profile: "MKT-PROF-PP6027-3",
  screws: "MKT-FIX-SCR-GKL-3.5X25",
  dowels: "MKT-FIX-DOWEL-NAIL-6X40",
  plaster: "MKT-ROTBAND-30",
  primer: "MKT-PNT-CERESIT-CT17-10",
} as const;

export type WallProducts = Partial<Record<keyof typeof WALL_SKUS, CalcLineProduct>>;

export type WallsInput = {
  /** длина стен (периметр помещения или сумма длин), м */
  length: number;
  /** высота, м */
  height: number;
  /** площадь окон и дверей, м² */
  openings: number;
  lining: boolean;
  layers: 1 | 2;
  moisture: boolean;
  plaster: boolean;
  /** средняя толщина штукатурки, мм */
  plasterMm: number;
  primer: boolean;
};

export const SHEET_M2 = 3; // лист 1200×2500
export const SHEET_WASTE = 0.1;
export const PROFILE_M_PER_M2 = 2; // ПП 60×27 на м² обшивки (стойки через 600 мм + перемычки)
export const PROFILE_LEN_M = 3;
export const SCREWS_PER_M2_LAYER = 17;
export const SCREWS_PER_KG = 950;
export const DOWELS_PER_M2 = 1.5;
export const DOWELS_PER_PACK = 200;
export const PLASTER_KG_PER_M2_MM = 0.85; // Ротбанд: 8,5 кг/м² при слое 10 мм
export const PLASTER_BAG_KG = 30;
export const PRIMER_L_PER_M2 = 0.15;
export const PRIMER_CAN_L = 10;

export const WALL_LIMITS = { length: [0.5, 500], height: [1, 10], openings: [0, 1000], plasterMm: [5, 50] } as const;

const fmt = (n: number) => (Math.round(n * 100) / 100).toLocaleString("ru-RU");

export function validateWalls(i: WallsInput): string | null {
  const names = { length: "Длина стен", height: "Высота", openings: "Проёмы", plasterMm: "Толщина штукатурки" };
  for (const key of ["length", "height", "openings", "plasterMm"] as const) {
    const [min, max] = WALL_LIMITS[key];
    const v = i[key];
    if (!Number.isFinite(v) || v < min || v > max) return `${names[key]}: от ${min} до ${max}`;
  }
  if (i.openings >= i.length * i.height) return "Проёмы больше площади стен";
  return null;
}

export function calcWalls(i: WallsInput, p: WallProducts): { area: number; lines: CalcLineView[]; warnings: string[] } {
  const area = Math.round((i.length * i.height - i.openings) * 100) / 100;
  const lines: CalcLineView[] = [];
  const warnings: string[] = [];

  if (i.lining) {
    const sheetArea = area * i.layers * (1 + SHEET_WASTE);
    lines.push({
      key: "sheets",
      title: i.moisture ? "Гипсокартон влагостойкий" : "Гипсокартон",
      basis: `${fmt(area)} м² × ${i.layers} ${i.layers === 1 ? "слой" : "слоя"} + 10% на подрезку, лист ${SHEET_M2} м²`,
      qty: Math.ceil(sheetArea / SHEET_M2),
      product: (i.moisture ? p.gklv : p.gkl) ?? null,
    });
    lines.push({
      key: "profile",
      title: "Профиль ПП 60×27",
      basis: `${PROFILE_M_PER_M2} м на м² (стойки через 600 мм), профиль ${PROFILE_LEN_M} м`,
      qty: Math.ceil((area * PROFILE_M_PER_M2) / PROFILE_LEN_M),
      product: p.profile ?? null,
    });
    lines.push({
      key: "screws",
      title: "Саморезы для гипсокартона",
      basis: `${SCREWS_PER_M2_LAYER} шт/м² на слой, около ${SCREWS_PER_KG} шт в 1 кг`,
      qty: Math.ceil((area * SCREWS_PER_M2_LAYER * i.layers) / SCREWS_PER_KG),
      product: p.screws ?? null,
    });
    lines.push({
      key: "dowels",
      title: "Дюбель-гвозди для каркаса",
      basis: `${fmt(DOWELS_PER_M2)} шт/м², упаковка ${DOWELS_PER_PACK} шт`,
      qty: Math.ceil((area * DOWELS_PER_M2) / DOWELS_PER_PACK),
      product: p.dowels ?? null,
    });
    if (i.layers === 2) warnings.push("Для второго слоя нужны саморезы 3,5×35 мм — менеджер добавит в КП.");
  }

  if (i.plaster) {
    const kg = area * i.plasterMm * PLASTER_KG_PER_M2_MM;
    lines.push({
      key: "plaster",
      title: "Штукатурка гипсовая",
      basis: `${fmt(area)} м² × ${i.plasterMm} мм × ${fmt(PLASTER_KG_PER_M2_MM)} кг = ${fmt(kg)} кг, мешок ${PLASTER_BAG_KG} кг`,
      qty: Math.ceil(kg / PLASTER_BAG_KG),
      product: p.plaster ?? null,
    });
    if (i.plasterMm > 30) warnings.push("Гипсовую штукатурку больше 30 мм наносят в два слоя по сетке.");
  }

  if (i.primer) {
    lines.push({
      key: "primer",
      title: "Грунтовка глубокого проникновения",
      basis: `${fmt(PRIMER_L_PER_M2)} л/м² × ${fmt(area)} м², канистра ${PRIMER_CAN_L} л`,
      qty: Math.ceil((area * PRIMER_L_PER_M2) / PRIMER_CAN_L),
      product: p.primer ?? null,
    });
  }

  return { area, lines, warnings };
}
