import { categoryPhotos } from "@/config/category-photos";
import { typePhotos } from "@/config/type-photos";

/**
 * Фото для примера, когда у товара нет своего: сначала по типу из названия, затем по подразделу, затем фото раздела.
 * Порядок правил важен. `scope` ограничивает правило разделом, чтобы «лента» или «коробка» не путались.
 */
const rules: [slug: string, re: RegExp, scope?: string][] = [
  // пускорегулирующая аппаратура: своего фото нет, и фото лампы ей не подходит
  ["ballast", /дроссель|стартер/i, "electro"],
  ["terminal", /клемм/i, "electro"],
  ["helmet", /(^|\s)каск[аи]([\s,]|$)/i, "ppe"],
  // кабельная «перчатка» ТПИ — это термоусадка, а не средство защиты
  ["gloves", /^(?!.*ТПИ).*(перчат|рукавиц|краги)/i],
  ["respirator", /респиратор|маска защит/i],
  ["vest", /жилет/i],
  ["anchor", /^(?!.*зажим).*(дюбел|анкер)/i],
  ["nail", /^(?!.*жидк).*гвозд/i],
  ["screw", /саморез|шуруп(?!ов)|глухарь|болт /i],
  ["nut", /гайка|шайба/i],
  ["drill-bit", /сверл|(^|\s)бур(\s|$)/i],
  ["disc", /круг отрезн|круг зачистн|диск /i, "tools"],
  ["grinder", /ушм|болгарк/i],
  ["drill", /дрел|перфоратор|шуруповерт|шуруповёрт/i],
  ["saw", /пила(\s|$)/i],
  ["mixer", /бетономешал/i],
  ["generator", /генератор/i],
  ["scaffold", /(^|\s)леса(\s|$)|вышка/i],
  ["trowel", /шпатель|кельма|мастерок/i],
  ["pliers", /плоскогуб|пассатиж|кусачк|клещи|бокорез/i],
  ["wrench", /ключ /i, "tools"],
  ["screwdriver", /отв[её]ртк/i],
  ["hammer", /^(?!.*отбойн).*(молоток|кувалд|киянк)/i],
  ["knife", /(^|\s)нож(\s|$)/i, "tools"],
  ["tape-measure", /рулетка/i],
  ["level", /^(?!.*лазер).*уровень/i, "tools"],
  ["tie", /стяжк|хомут/i],
  ["lug", /наконечник|гильза|НШВИ|НКИ|НВИ/i],
  ["gland", /сальник|гермоввод|зажим кабельн/i],
  ["junction", /коробка|подрозетник/i, "electro"],
  ["extension", /^(?!.*коннектор).*удлинитель(?! профил)/i, "electro"],
  ["floor-heating", /т[её]плый пол|греющ/i],
  ["socket", /розетк|вилка|разъ[её]м/i, "electro"],
  ["rcd", /узо|дифавт|диф\.?\s?авт|АВДТ/i],
  ["breaker", /авт\.\s*выкл|авт\.|автомат|ВА ?47|ВА ?88/i, "electro"],
  ["switch", /выкл|переключател|рамка|диммер/i, "electro"],
  ["fuse", /предохранител|плавкая|ППН|ПН-2/i, "electro"],
  ["contactor", /контактор|пускател|КМИ|КМЭ/i],
  ["relay", /реле/i],
  ["transformer", /трансформатор/i],
  ["meter", /сч[её]тчик/i],
  ["button", /кнопк|пост /i, "electro"],
  ["busbar", /шина/i, "electro"],
  ["panel", /щит|ЩРН|ЩРВ|ЩУ|бокс|корпус|ящик/i, "electro"],
  ["street-light", /ДКУ|уличн|консольн|опора/i, "electro"],
  ["floodlight", /прожектор/i],
  ["lamp", /лампа(?! паяльн|\s+сигн)/i, "electro"],
  ["tube-lamp", /ЛПО|ЛСП|люмин|T8|ЭПРА/i, "electro"],
  ["cable", /кабель(?!-)|ВВГ|КГ ?\d|ВБШв|СИП/i, "electro"],
  ["wire", /провод|ПВС|ПуГВ|ШВВП/i, "electro"],
  ["tray", /лоток/i, "electro"],
  ["raceway", /кабель-канал/i],
  ["conduit", /гофр|труб/i, "electro"],
  ["foam", /пена/i],
  ["sealant", /герметик|жидкие гвозди/i],
  ["paint", /краск|эмал|грунтов/i],
  ["valve", /кран |вентил|задвижк|клапан/i, "pipes"],
  ["membrane", /мембран|пл[её]нка|изоспан/i],
  // лежат в разделах с чужим для них фото: пусть остаётся фото раздела
  ["none", /скотч|поликарбонат|стеклоизол|рубероид|^клей(?!-пена)/i],
];

const bySection: Record<string, string> = {
  "el-sockets": "socket",
  "el-breakers": "breaker",
  "el-lighting": "lamp",
  "el-boards": "panel",
  "el-cable": "cable",
  "el-channels": "raceway",
  "anchors": "anchor",
  "screws": "screw",
  "ppr-fittings": "ppr-fitting",
  "ppr-pipes": "ppr-pipe",
  "pe-pipes": "pe-pipe",
  "sewer": "sewer",
  "valves": "valve",
  "profnastil": "profile-sheet",
  "metal-tile": "metal-tile",
  "gutters": "gutter",
  "roof-extras": "flashing",
  "slate": "slate",
  "roof-membranes": "membrane",
  "facade-membranes": "membrane",
  "siding": "siding",
  "siding-extras": "siding",
  "facade-panels": "facade-panel",
  "gloves": "gloves",
  "foam-sealants": "foam",
  "paints-primers": "paint",
};

/** "type:lamp" | "category:electro" | null */
export function typePhotoPath(name: string, slug: string, parentSlug: string | null): string | null {
  const root = parentSlug ?? slug;
  const byName = rules.find(([, re, scope]) => (!scope || scope === root) && re.test(name))?.[0];
  const type = byName ?? bySection[slug];
  if (type && typePhotos[type]) return `type:${type}`;
  return categoryPhotos[root] ? `category:${root}` : null;
}
