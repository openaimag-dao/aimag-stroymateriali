"use client";

import { useMemo, useState } from "react";
import { CalcResultPanel, Choice, NumberField, Toggle } from "./calc-ui";
import {
  calcRoof,
  coveringColors,
  ralLabel,
  validate,
  type CalcProduct,
  type Covering,
  type RoofInput,
  type RoofType,
} from "@/lib/roof-calc";

const RAL_HEX: Record<string, string> = {
  RAL3005: "#5E2129",
  RAL6005: "#2F4538",
  RAL8017: "#45322E",
  RAL9003: "#F4F4F4",
};

export function RoofCalculator({ products }: { products: CalcProduct[] }) {
  const [type, setType] = useState<RoofType>("gable");
  const [covering, setCovering] = useState<Covering>("metal-tile");
  const [length, setLength] = useState("10");
  const [width, setWidth] = useState("8");
  const [pitch, setPitch] = useState("30");
  const [overhang, setOverhang] = useState("0.5");
  const [withGutters, setWithGutters] = useState(true);
  const [withMembrane, setWithMembrane] = useState(true);
  const [color, setColor] = useState<string | null>(null);

  const colors = useMemo(() => coveringColors(products, covering), [products, covering]);
  const activeColor = color && colors.includes(color) ? color : (colors[0] ?? null);

  const input: RoofInput = {
    type,
    covering,
    length: Number(length.replace(",", ".")),
    width: Number(width.replace(",", ".")),
    pitch: Number(pitch.replace(",", ".")),
    overhang: Number(overhang.replace(",", ".")),
    withGutters,
    withMembrane,
  };
  const error = validate(input);
  const result = error ? null : calcRoof(input, products, activeColor);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
      <div className="card flex flex-col gap-5 p-6">
        <Choice
          legend="Тип крыши"
          value={type}
          onChange={setType}
          options={[
            { value: "gable", label: "Двускатная" },
            { value: "shed", label: "Односкатная" },
          ]}
        />
        <Choice
          legend="Покрытие"
          value={covering}
          onChange={setCovering}
          options={[
            { value: "metal-tile", label: "Металлочерепица" },
            { value: "profnastil", label: "Профнастил" },
          ]}
        />
        <div className="grid grid-cols-2 gap-3.5">
          <NumberField label="Длина дома" unit="м" value={length} onChange={setLength} hint={type === "gable" ? "вдоль конька" : "вдоль карниза"} />
          <NumberField label="Ширина дома" unit="м" value={width} onChange={setWidth} hint={type === "gable" ? "поперёк конька" : "от карниза до карниза"} />
          <NumberField label="Уклон" unit="°" value={pitch} onChange={setPitch} step="1" hint="обычно 25–45°" />
          <NumberField label="Свес" unit="м" value={overhang} onChange={setOverhang} hint="с каждой стороны" />
        </div>
        {colors.length > 0 && (
          <fieldset className="flex flex-col gap-1.5 text-sm font-medium">
            <legend className="mb-1.5">Цвет</legend>
            <div className="flex flex-wrap gap-2">
              {colors.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={activeColor === c}
                  onClick={() => setColor(c)}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
                    activeColor === c ? "border-signal bg-signal/10 font-semibold" : "border-steel-200 hover:border-steel-400"
                  }`}
                >
                  <span className="h-4 w-4 rounded-full border border-steel-300" style={{ background: RAL_HEX[c] ?? "#999" }} aria-hidden="true" />
                  {ralLabel(c)}
                </button>
              ))}
            </div>
          </fieldset>
        )}
        <div className="flex flex-col gap-2">
          <Toggle label="Гидро-ветрозащитная мембрана" checked={withMembrane} onChange={setWithMembrane} />
          <Toggle label="Водосточный желоб" checked={withGutters} onChange={setWithGutters} />
        </div>
      </div>

      <CalcResultPanel
        error={error}
        lines={result?.lines ?? []}
        warnings={result?.warnings ?? []}
        stats={
          result && (
            <>
              <span>
                Площадь скатов: <b className="text-foreground">{result.area.toLocaleString("ru-RU")} м²</b>
              </span>
              <span>Длина ската: {result.slopeLength.toLocaleString("ru-RU")} м</span>
              <span>Карниз: {result.eaveLength.toLocaleString("ru-RU")} м</span>
            </>
          )
        }
        footnote={`Расчёт по типовым нормам: запас на подрезку ${covering === "metal-tile" ? "15" : "10"}%, 8 саморезов на м². Ендовы, примыкания, планки и кронштейны водостока считает менеджер по чертежу, оптовая цена — в КП.`}
      />
    </div>
  );
}
