"use client";

import { useState } from "react";
import { calcWalls, validateWalls, type WallProducts, type WallsInput } from "@/lib/walls-calc";
import { CalcResultPanel, Choice, NumberField, Toggle } from "./calc-ui";

const num = (v: string) => Number(v.replace(",", "."));

export function WallsCalculator({ products }: { products: WallProducts }) {
  const [length, setLength] = useState("20");
  const [height, setHeight] = useState("2.7");
  const [openings, setOpenings] = useState("4");
  const [lining, setLining] = useState(true);
  const [layers, setLayers] = useState<"1" | "2">("1");
  const [moisture, setMoisture] = useState(false);
  const [plaster, setPlaster] = useState(false);
  const [plasterMm, setPlasterMm] = useState("10");
  const [finish, setFinish] = useState(false);
  const [primer, setPrimer] = useState(true);

  const input: WallsInput = {
    length: num(length),
    height: num(height),
    openings: num(openings || "0"),
    lining,
    layers: layers === "2" ? 2 : 1,
    moisture,
    plaster,
    plasterMm: num(plasterMm),
    finish,
    primer,
  };
  const error = validateWalls(input);
  const result = error ? null : calcWalls(input, products);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
      <div className="card flex flex-col gap-5 p-6">
        <div className="grid grid-cols-2 gap-3.5">
          <NumberField label="Длина стен" unit="м" value={length} onChange={setLength} hint="периметр или сумма стен" />
          <NumberField label="Высота" unit="м" value={height} onChange={setHeight} />
          <NumberField label="Окна и двери" unit="м²" value={openings} onChange={setOpenings} hint="вычтем из площади" />
        </div>

        <fieldset className="flex flex-col gap-3 border-t border-steel-100 pt-4">
          <Toggle label="Обшивка гипсокартоном по каркасу" checked={lining} onChange={setLining} />
          {lining && (
            <div className="flex flex-col gap-3 pl-6">
              <Choice
                legend="Слоёв гипсокартона"
                value={layers}
                onChange={setLayers}
                options={[
                  { value: "1", label: "1 слой" },
                  { value: "2", label: "2 слоя" },
                ]}
              />
              <Toggle label="Влагостойкий (ГКЛВ) — ванная, кухня" checked={moisture} onChange={setMoisture} />
            </div>
          )}
        </fieldset>

        <fieldset className="flex flex-col gap-3 border-t border-steel-100 pt-4">
          <Toggle label="Штукатурка гипсовая" checked={plaster} onChange={setPlaster} />
          {plaster && (
            <div className="grid grid-cols-2 gap-3.5 pl-6">
              <NumberField label="Средний слой" unit="мм" value={plasterMm} onChange={setPlasterMm} step="1" hint="обычно 10–20 мм" />
            </div>
          )}
        </fieldset>

        <fieldset className="flex flex-col gap-3 border-t border-steel-100 pt-4">
          <Toggle label="Финишная шпаклёвка под покраску" checked={finish} onChange={setFinish} />
          <Toggle label="Грунтовка перед отделкой" checked={primer} onChange={setPrimer} />
        </fieldset>
      </div>

      <CalcResultPanel
        error={error}
        lines={result?.lines ?? []}
        warnings={result?.warnings ?? []}
        emptyText="Отметьте, что посчитать: обшивку, штукатурку, шпаклёвку или грунтовку."
        stats={
          result && (
            <span>
              Площадь стен: <b className="text-foreground">{result.area.toLocaleString("ru-RU")} м²</b>
            </span>
          )
        }
        footnote="Нормы Knauf (обшивка С 623): лист 1200×2500 +10%, ПП 60×27 — 2 м/м², ПН 28×27 — 0,7 м/м², подвесы 0,7 шт/м², 17 саморезов на м² на слой, Фуген 0,4–0,6 кг/м², серпянка 1,2 м/м²; Ротбанд 8,5 кг/м² при 10 мм; финишная шпаклёвка 1,2 кг/м². Точный раскрой и оптовая цена — в КП."
      />
    </div>
  );
}
