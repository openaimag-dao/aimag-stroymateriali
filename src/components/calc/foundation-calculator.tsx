"use client";

import { useState } from "react";
import {
  calcFoundation,
  validateFoundation,
  type BarDiameter,
  type ConcreteGrade,
  type FoundationInput,
  type FoundationProducts,
  type FoundationType,
} from "@/lib/foundation-calc";
import { CalcResultPanel, Choice, NumberField, Toggle } from "./calc-ui";

const num = (v: string) => Number(v.replace(",", "."));

const defaults: Record<FoundationType, { length: string; width: string; height: string; bar: BarDiameter }> = {
  strip: { length: "40", width: "0.4", height: "0.8", bar: 12 },
  slab: { length: "10", width: "8", height: "0.3", bar: 12 },
};

export function FoundationCalculator({ products }: { products: FoundationProducts }) {
  const [type, setType] = useState<FoundationType>("strip");
  const [length, setLength] = useState(defaults.strip.length);
  const [width, setWidth] = useState(defaults.strip.width);
  const [height, setHeight] = useState(defaults.strip.height);
  const [grade, setGrade] = useState<ConcreteGrade>("M250");
  const [bar, setBar] = useState<`${BarDiameter}`>("12");
  const [selfMix, setSelfMix] = useState(true);

  function switchType(t: FoundationType) {
    setType(t);
    setLength(defaults[t].length);
    setWidth(defaults[t].width);
    setHeight(defaults[t].height);
    setBar(`${defaults[t].bar}`);
  }

  const input: FoundationInput = {
    type,
    length: num(length),
    width: num(width),
    height: num(height),
    grade,
    bar: Number(bar) as BarDiameter,
    selfMix,
  };
  const error = validateFoundation(input);
  const result = error ? null : calcFoundation(input, products);
  const strip = type === "strip";

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
      <div className="card flex flex-col gap-5 p-6">
        <Choice
          legend="Тип фундамента"
          value={type}
          onChange={switchType}
          options={[
            { value: "strip", label: "Ленточный" },
            { value: "slab", label: "Плита" },
          ]}
        />
        <div className="grid grid-cols-2 gap-3.5">
          <NumberField
            label={strip ? "Длина ленты" : "Длина плиты"}
            unit="м"
            value={length}
            onChange={setLength}
            hint={strip ? "периметр + внутренние стены" : undefined}
          />
          <NumberField label={strip ? "Ширина ленты" : "Ширина плиты"} unit="м" value={width} onChange={setWidth} step="0.05" />
          <NumberField
            label={strip ? "Высота ленты" : "Толщина плиты"}
            unit="м"
            value={height}
            onChange={setHeight}
            step="0.05"
            hint={strip ? "с заглублением" : "обычно 0,2–0,4 м"}
          />
        </div>
        <Choice
          legend="Марка бетона"
          value={grade}
          onChange={setGrade}
          options={[
            { value: "M200", label: "М200" },
            { value: "M250", label: "М250" },
            { value: "M300", label: "М300" },
          ]}
        />
        <Choice
          legend="Рабочая арматура"
          value={bar}
          onChange={setBar}
          options={(["10", "12", "14", "16"] as const).map((d) => ({ value: d, label: `${d} мм` }))}
        />
        <Toggle label="Замешиваю бетон сам (цемент, щебень, песок)" checked={selfMix} onChange={setSelfMix} />
      </div>

      <CalcResultPanel
        error={error}
        lines={result?.lines ?? []}
        warnings={result?.warnings ?? []}
        stats={
          result && (
            <>
              <span>
                Бетон: <b className="text-foreground">{result.concrete.toLocaleString("ru-RU")} м³</b> (с запасом 5%)
              </span>
              <span>Арматура: {result.rebarT.toLocaleString("ru-RU")} т</span>
            </>
          )
        }
        footnote={
          strip
            ? "Типовая схема: два пояса по 2 стержня (при ширине от 0,5 м — по 3), хомуты Ø8 через 0,5 м, нахлёст 10%. Цемент М500: М200 — 250 кг/м³, М250 — 290, М300 — 330. Если есть проект — считаем по нему, оптовая цена — в КП."
            : "Типовая схема: две сетки с ячейкой 200×200 мм, вертикальные связи Ø10 через 0,6 м, нахлёст 10%. Цемент М500: М200 — 250 кг/м³, М250 — 290, М300 — 330. Если есть проект — считаем по нему, оптовая цена — в КП."
        }
      />
    </div>
  );
}
