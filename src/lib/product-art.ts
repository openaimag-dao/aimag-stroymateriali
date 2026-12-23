/** Какую иллюстрацию показать товару без фото — определяется по наименованию. Порядок правил важен. */
const rules = [
  ["screw", /саморез|шуруп(?!ов)|дюбел|анкер/i],
  ["membrane", /мембран|пл[её]нк|изоспан|серпянк/i],
  ["sheet", /шифер/i],
  ["siding", /сайдинг|фасадн\S* панел|j-профил/i],
  ["bracket", /кронштейн|подвес/i],
  ["profile", /профиль/i],
  ["drywall", /гипсокартон гкл|гипсокартон knauf|гклв?\b/i],
  ["bag", /цемент|штукатурк|шпакл|шпатл|клей|смесь/i],
  ["rebar", /арматур|уголок|профтруб|лист стал/i],
  ["insulation", /вата|утеплител|пенопласт|пенополистирол/i],
  ["cable", /кабел|провод/i],
  ["valve", /кран |вентил|задвижк/i],
  ["fitting", /муфт|угольник|тройник|фитинг/i],
  ["pipe", /труба/i],
  ["gutter", /желоб|водосто/i],
  ["ridge", /кон[её]к|планк/i],
  ["tile", /металлочерепиц/i],
  ["sheet", /профнастил/i],
  ["tube", /пена|герметик/i],
  ["bucket", /краск|эмал|грунт/i],
  ["disc", /круг отрезн|диск|\bбур\b|бур по/i],
  ["mixer", /бетономешал/i],
  ["barrow", /тачк/i],
  ["gloves", /перчат|рукавиц/i],
  ["helmet", /каск/i],
  ["vest", /жилет/i],
  ["ruler", /уровень|рулетк/i],
  ["tool", /перфоратор|дрел|шуруповерт|шуруповёрт|ушм|болгарк|инвертор|свароч/i],
] as const;

export type ArtKind = (typeof rules)[number][0] | "box";

export function artKind(name: string): ArtKind {
  return rules.find(([, re]) => re.test(name))?.[0] ?? "box";
}

const ral: Record<string, string> = { "3005": "#6b2330", "6005": "#1d5040", "8017": "#4a332c", "9003": "#eef0f2", "5005": "#1e4f8a", "7024": "#474a51" };

/** Цвет металла из «RAL 8017» в названии. */
export function artColor(name: string): string | null {
  const code = name.match(/RAL\s?(\d{4})/i)?.[1];
  return code ? (ral[code] ?? null) : null;
}

/** Фото для примера (по типу товара или разделу), а не снимок самого товара. */
export function isSamplePhoto(path: string | null | undefined): boolean {
  return /^(type|category):/.test(path ?? "");
}

export function productImageUrl(path: string | null | undefined): string | null {
  if (path && isSamplePhoto(path)) {
    const [kind, slug] = path.split(":");
    return `/${kind === "type" ? "types" : "categories"}/${slug}.jpg`;
  }
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return path && base ? `${base}/storage/v1/object/public/product-images/${path}` : null;
}
