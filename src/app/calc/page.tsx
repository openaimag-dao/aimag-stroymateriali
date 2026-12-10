import Link from "next/link";
import type { Metadata } from "next";
import { Construction, Home, PaintBucket } from "lucide-react";

export const metadata: Metadata = {
  title: "Калькуляторы стройматериалов",
  description: "Рассчитайте кровлю, фундамент, гипсокартон и штукатурку по размерам объекта и положите список в корзину. Цены с НДС.",
  alternates: { canonical: "/calc" },
};

const calcs = [
  { href: "/calc/roof", title: "Кровля", text: "Металлочерепица или профнастил, конёк, мембрана, саморезы и водосток", Icon: Home },
  { href: "/calc/foundation", title: "Фундамент", text: "Бетон, цемент, щебень, песок и арматура для ленты или плиты", Icon: Construction },
  { href: "/calc/walls", title: "Гипсокартон и штукатурка", text: "ГКЛ/ГКЛВ, профили ПП и ПН, подвесы, крепёж, шпаклёвка, серпянка, Ротбанд и грунтовка", Icon: PaintBucket },
];

export default function CalcIndexPage() {
  return (
    <div className="container flex flex-col gap-6 py-8">
      <h1 className="font-display text-[34px] font-semibold tracking-tight">Калькуляторы</h1>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
        {calcs.map(({ href, title, text, Icon }) => (
          <Link key={href} href={href} className="card flex items-start gap-4 p-6 hover:border-signal">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-signal/15 text-signal-800">
              <Icon className="h-6 w-6" aria-hidden="true" strokeWidth={1.7} />
            </span>
            <span className="flex flex-col gap-1">
              <span className="text-lg font-semibold">{title}</span>
              <span className="text-sm text-steel-500">{text}</span>
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
