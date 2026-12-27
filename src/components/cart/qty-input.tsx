"use client";

import { useState } from "react";
import { parseQty } from "@/lib/qty";

/**
 * Поле количества. Пока человек печатает, хранится набранный текст: поле можно очистить,
 * не получив обратно «1». Число уходит наверх, только когда оно правильное.
 */
export function QtyInput({ value, onChange, id, className = "field w-24", label }: { value: number; onChange: (n: number) => void; id?: string; className?: string; label?: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      id={id}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      aria-label={label}
      value={draft ?? String(value).replace(".", ",")}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        setDraft(e.target.value);
        const n = parseQty(e.target.value);
        if (n !== null) onChange(n);
      }}
      // пустое или неверное значение: возвращаем последнее правильное
      onBlur={() => setDraft(null)}
      className={className}
    />
  );
}
