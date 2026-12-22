/** Публичный адрес сайта для canonical, sitemap и писем. */
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://aimag-stroy.store").replace(/\/$/, "");

export const siteConfig = {
  name: "AIMAG Стройматериалы",
  description:
    "Стройматериалы оптом для ТОО и ИП Казахстана: оптовые цены с НДС, КП и счёт за минуты, доставка 1–3 дня.",
  phone: "+7 705 615-17-17",
  phoneHref: "tel:+77056151717",
  whatsapp: "77056151717", // номер для wa.me, без «+»
  email: "sales@aimag.kz",
  city: "Шымкент",
  vatPct: 16,
  quoteValidDays: 7,
  specResponseMinutes: 15,
  /** Продавец для оферты и политики. Совпадает с продавцом по умолчанию в КП и счетах. */
  legal: {
    seller: "ИП Bereke",
    sellerCity: "г. Шымкент",
    updated: "2026-12-22",
  },
};

/** Стартовые категории — совпадают с seed в supabase/migrations/0001_init.sql. */
export const categories = [
  {
    slug: "electro",
    name: "Электротехника и кабель",
    items: "Кабель ВВГ, провод, автоматы, щиты, светильники",
    icon: "Zap",
  },
  {
    slug: "dry-mixes",
    name: "Сухие смеси и гипсокартон",
    items: "Штукатурки, шпатлёвки, клей для плитки, ГКЛ, профиль",
    icon: "PaintBucket",
  },
  {
    slug: "insulation",
    name: "Теплоизоляция",
    items: "Минвата, стекловата, пенополистирол, плёнки",
    icon: "Layers",
  },
  {
    slug: "metal",
    name: "Металлопрокат",
    items: "Арматура, профтруба, уголок, лист",
    icon: "Construction",
  },
  {
    slug: "pipes",
    name: "Сантехника и трубы",
    items: "Трубы PP-R и ПНД, фитинги, муфты, краны, канализация",
    icon: "Wrench",
  },
  {
    slug: "roofing",
    name: "Кровля",
    items: "Металлочерепица, профнастил, доборные элементы, водосток",
    icon: "Home",
  },
  {
    slug: "facade",
    name: "Фасад",
    items: "Сайдинг, фасадные панели, подсистема вентфасада",
    icon: "Building2",
  },
  {
    slug: "blocks",
    name: "Стеновые материалы и инертные",
    items: "Кирпич, газоблок, ЖБИ, бетон, песок, щебень",
    icon: "Blocks",
  },
  {
    slug: "wood",
    name: "Пиломатериалы и плиты",
    items: "Доска, брус, OSB, фанера, ЦСП",
    icon: "Trees",
  },
  {
    slug: "tools",
    name: "Инструменты и оборудование",
    items: "Перфораторы, УШМ, шуруповёрты, бетономешалки, тачки, круги и буры",
    icon: "Hammer",
  },
  {
    slug: "fasteners",
    name: "Крепёж",
    items: "Саморезы, анкеры, дюбель-гвозди",
    icon: "Nut",
  },
  {
    slug: "paints",
    name: "Лакокраска и химия",
    items: "Грунтовка, эмали, фасадная краска, пена, герметики",
    icon: "PaintRoller",
  },
  {
    slug: "ppe",
    name: "Спецодежда и СИЗ",
    items: "Перчатки, каски, сигнальные жилеты",
    icon: "HardHat",
  },
] as const;

export type CategorySlug = (typeof categories)[number]["slug"];
