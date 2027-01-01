"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { sendLead } from "@/app/leads/actions";

/** Заявка без регистрации: имя и телефон, менеджер перезвонит. */
export function LeadForm({
  items,
  title = "Перезвоним и посчитаем",
  hint = "Без регистрации: оставьте имя и телефон.",
  defaultComment = "",
  list = false,
}: {
  items: { productId: string; qty?: number }[];
  title?: string;
  hint?: string;
  defaultComment?: string;
  list?: boolean; // комментарий — это список материалов: поле в несколько строк
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [comment, setComment] = useState(defaultComment);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, startTransition] = useTransition();

  if (sent) {
    return (
      <p role="status" className="rounded-lg bg-emerald-50 p-4 text-sm text-emerald-900">
        Заявка принята. Менеджер перезвонит вам в рабочее время.
      </p>
    );
  }

  return (
    <form
      className="flex flex-col gap-2.5 rounded-[10px] border border-input p-4"
      onSubmit={(e) => {
        e.preventDefault();
        setError("");
        startTransition(async () => {
          const res = await sendLead({ name, phone, comment, items }).catch(() => ({ ok: undefined, error: "Нет связи, попробуйте ещё раз." }));
          if (res.ok) setSent(true);
          else setError(res.error ?? "Не удалось отправить.");
        });
      }}
    >
      <p className="font-semibold">{title}</p>
      <p className="text-[13px] text-muted-foreground">{hint}</p>
      <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={80} autoComplete="name" aria-label="Имя" placeholder="Имя" className="field" />
      <input value={phone} onChange={(e) => setPhone(e.target.value)} required maxLength={30} type="tel" autoComplete="tel" aria-label="Телефон" placeholder="+7 701 234 56 78" className="field" />
      {list ? (
        <textarea value={comment} onChange={(e) => setComment(e.target.value)} required maxLength={1000} rows={5} aria-label="Список материалов" placeholder={"Что и сколько нужно, например:\nкабель ВВГнг 3х2,5 — 200 м\nцемент М500 — 50 мешков"} className="field h-auto py-2" />
      ) : (
        <input value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} aria-label="Комментарий" placeholder="Что и сколько нужно (необязательно)" className="field" />
      )}
      <button disabled={pending} className="btn-signal h-12">{pending ? "Отправляем…" : "Жду звонка"}</button>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <p className="text-[12px] leading-snug text-muted-foreground">
        Нажимая кнопку, вы соглашаетесь на <Link href="/legal/privacy" className="underline">обработку персональных данных</Link>.
      </p>
    </form>
  );
}
