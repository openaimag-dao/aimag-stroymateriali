import { calcFoundation } from "@/lib/foundation-calc";
import { calcRoof, SCREWS_PER_M2 } from "@/lib/roof-calc";
import { calcWalls } from "@/lib/walls-calc";
import { siteConfig } from "@/config/site";

/** Статьи для поиска. Цифры в примерах считают те же калькуляторы, что и на сайте, поэтому не расходятся с ними. */
export type Section = { heading: string; paragraphs?: string[]; list?: string[] };
export type Article = {
  slug: string;
  title: string;
  description: string;
  updated: string;
  intro: string;
  sections: Section[];
  links: { href: string; label: string }[];
};

const n = (v: number) => v.toLocaleString("ru-RU");

const roof = calcRoof(
  { type: "gable", length: 10, width: 8, pitch: 25, overhang: 0.5, covering: "metal-tile", withGutters: true, withMembrane: true },
  [],
  null,
);
const walls = calcWalls(
  { length: 18, height: 2.7, openings: 5, lining: true, layers: 1, moisture: false, plaster: false, plasterMm: 10, primer: true },
  {},
);
const strip = calcFoundation({ type: "strip", length: 40, width: 0.4, height: 0.8, grade: "M250", bar: 12, selfMix: false }, {});

const lines = (items: { title: string; qty: number; basis: string }[]) => items.map((l) => `${l.title}: ${n(l.qty)} — ${l.basis}`);

export const articles: Article[] = [
  {
    slug: "raschet-metallocherepicy",
    title: "Как рассчитать металлочерепицу на двускатную крышу",
    description: "Площадь скатов, запас на подрезку, конёк, мембрана и саморезы — расчёт на примере дома 10×8 м.",
    updated: "2026-12-24",
    intro: "Материал на крышу считают от площади скатов, а не от площади дома: мешают уклон и свесы. Ниже порядок расчёта и готовый пример.",
    sections: [
      {
        heading: "Порядок расчёта",
        list: [
          "Длина ската: половину ширины дома вместе со свесом разделите на косинус угла наклона.",
          "Площадь: длина ската × длина карниза (длина дома плюс два свеса) × 2 ската.",
          "Запас на подрезку и нахлёсты: для металлочерепицы около 15%, для профнастила около 10%.",
          `Саморезы: в среднем ${SCREWS_PER_M2} штук на квадратный метр.`,
        ],
      },
      {
        heading: "Пример: дом 10×8 м, уклон 25°, свесы 0,5 м",
        paragraphs: [`Длина ската ${n(roof.slopeLength)} м, площадь двух скатов ${n(roof.area)} м².`],
        list: lines(roof.lines),
      },
      {
        heading: "Что проверить перед заказом",
        paragraphs: [
          "Уклон должен быть не меньше рекомендованного производителем: для металлочерепицы обычно от 14°. На сложной крыше с ендовами и слуховыми окнами отходов больше, точный раскрой листов лучше доверить менеджеру по чертежу.",
        ],
      },
    ],
    links: [
      { href: "/calc/roof", label: "Калькулятор кровли" },
      { href: "/catalog/roofing", label: "Кровельные материалы" },
    ],
  },
  {
    slug: "skolko-gipsokartona-nuzhno",
    title: "Сколько гипсокартона и профиля нужно на стены",
    description: "Листы ГКЛ, профиль, подвесы, саморезы, шпаклёвка и грунтовка — расчёт обшивки стен на примере.",
    updated: "2026-12-24",
    intro: "Для обшивки по каркасу мало посчитать листы: без профиля, крепежа и заделки швов работа встанет. Вот полный список на примере комнаты.",
    sections: [
      {
        heading: "Как считать",
        list: [
          "Площадь стен: общая длина × высота минус окна и двери.",
          "Листы: площадь с запасом 10% разделить на 3 м² (лист 1200×2500 мм).",
          "Профиль, крепёж и смеси считают по расходу на квадратный метр.",
        ],
      },
      {
        heading: "Пример: стены 18 м, высота 2,7 м, проёмы 5 м², один слой",
        paragraphs: [`Площадь обшивки ${n(walls.area)} м².`],
        list: lines(walls.lines),
      },
      {
        heading: "Влажные помещения",
        paragraphs: ["В санузлах и на кухне берут влагостойкий гипсокартон (ГКЛВ), а под плитку обычно делают обшивку в два слоя."],
      },
    ],
    links: [
      { href: "/calc/walls", label: "Калькулятор гипсокартона и штукатурки" },
      { href: "/catalog/dry-mixes", label: "Сухие смеси и гипсокартон" },
    ],
  },
  {
    slug: "beton-i-armatura-dlya-lentochnogo-fundamenta",
    title: "Бетон и арматура для ленточного фундамента: как посчитать",
    description: "Объём бетона, продольная арматура, хомуты и вязальная проволока — пример для ленты 40 м.",
    updated: "2026-12-24",
    intro: "Расчёт нужен, чтобы заранее заказать материалы. Сечение ленты и схему армирования задаёт проект дома с учётом грунта.",
    sections: [
      {
        heading: "Объём бетона",
        paragraphs: ["Общая длина ленты (периметр и внутренние стены) × ширина × высота, плюс около 5% запаса."],
      },
      {
        heading: `Пример: лента 40 м, сечение 0,4×0,8 м, бетон М250`,
        paragraphs: [`Объём ленты ${n(strip.volume)} м³, с запасом ${n(strip.concrete)} м³. Арматуры около ${n(strip.rebarT)} т.`],
        list: lines(strip.lines),
      },
      {
        heading: "Важно",
        paragraphs: ["Это ориентировочный расчёт по типовой схеме. Перед заливкой сверьте количество и диаметры с проектом или проектировщиком."],
      },
    ],
    links: [
      { href: "/calc/foundation", label: "Калькулятор фундамента" },
      { href: "/catalog/metal", label: "Металлопрокат и арматура" },
    ],
  },
  {
    slug: "kak-kupit-strojmaterialy-optom-too-ip",
    title: "Как ТОО и ИП купить стройматериалы оптом: КП, счёт и доставка",
    description: "Как получить коммерческое предложение и счёт с НДС на свою компанию и загрузить спецификацию.",
    updated: "2026-12-24",
    intro: "Покупателю-компании нужны цена с НДС, КП для согласования, счёт на оплату и понятная доставка. Вот как это устроено у нас.",
    sections: [
      {
        heading: "Четыре шага",
        list: [
          "Войдите по рабочему email и укажите БИН или ИИН компании.",
          "Соберите корзину в каталоге или загрузите свою спецификацию файлом.",
          `Получите КП и счёт с НДС ${siteConfig.vatPct}% в PDF. КП действует ${siteConfig.quoteValidDays} дней.`,
          `Оплатите счёт и выберите самовывоз в ${siteConfig.city}е или доставку по Казахстану.`,
        ],
      },
      {
        heading: "Если цены или товара нет",
        paragraphs: ["У части позиций цена по запросу. Оставьте заявку на звонок на странице товара: менеджер посчитает цену и при необходимости найдёт товар под заказ."],
      },
    ],
    links: [
      { href: "/spec", label: "Загрузить спецификацию" },
      { href: "/catalog", label: "Каталог" },
      { href: "/legal/delivery", label: "Доставка и возврат" },
    ],
  },
];

export const findArticle = (slug: string) => articles.find((a) => a.slug === slug);
