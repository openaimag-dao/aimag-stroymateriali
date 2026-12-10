"use client";

import { useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { Star } from "lucide-react";
import type { ReviewState } from "@/app/account/quotes/[id]/review-actions";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-signal h-11 self-start">
      {pending ? "Отправляем…" : "Отправить отзыв"}
    </button>
  );
}

export function ReviewForm({ action }: { action: (prev: ReviewState, form: FormData) => Promise<ReviewState> }) {
  const [state, formAction] = useFormState<ReviewState, FormData>(action, undefined);
  const [rating, setRating] = useState(5);

  if (state?.ok) {
    return <p role="status" className="card bg-emerald-50 p-5 text-emerald-900">{state.ok}</p>;
  }

  return (
    <form action={formAction} className="card flex flex-col gap-3.5 p-6">
      <h2 className="text-[19px] font-semibold">Как всё прошло? Оставьте отзыв</h2>
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1 text-sm font-medium">Оценка</legend>
        <input type="hidden" name="rating" value={rating} />
        <div className="flex gap-1" role="radiogroup" aria-label="Оценка">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} из 5`}
              onClick={() => setRating(n)}
              className="rounded p-0.5"
            >
              <Star className={`h-7 w-7 ${n <= rating ? "fill-signal text-signal" : "text-steel-300"}`} aria-hidden="true" />
            </button>
          ))}
        </div>
      </fieldset>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Отзыв
        <textarea
          name="body"
          required
          minLength={10}
          maxLength={2000}
          rows={4}
          className="field min-h-[110px] py-2.5"
          placeholder="Сроки, качество товара, работа менеджера и водителя"
        />
      </label>
      <p className="text-xs text-steel-500">На сайте покажем ваше имя и название компании. Отзыв публикуется после проверки.</p>
      {state?.error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{state.error}</p>
      )}
      <Submit />
    </form>
  );
}
