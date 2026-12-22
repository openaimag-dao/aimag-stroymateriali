"use client";

import { useState } from "react";
import { findBySku, uploadForFound, uploadProductPhoto } from "./actions";

const errors = {
  file: "Выберите файл.",
  format: "Нужна картинка JPG, PNG или WEBP.",
  upload: "Не удалось сохранить фото.",
  filter: "Сначала выберите раздел или введите поиск.",
};

/** Уменьшает снимок до 1200 px и сохраняет в JPEG: фото с телефона часто больше лимита 3 МБ. */
async function shrink(file: File): Promise<File> {
  try {
    const img = await createImageBitmap(file, { imageOrientation: "from-image" });
    const k = Math.min(1, 1200 / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * k);
    canvas.height = Math.round(img.height * k);
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.fillStyle = "#fff"; // прозрачный фон PNG не должен стать чёрным
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85));
    return blob ? new File([blob], "photo.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file; // сервер проверит формат и размер
  }
}

async function send(productId: string, file: File, groupId?: string | null): Promise<string | null> {
  const form = new FormData();
  form.set("productId", productId);
  form.set("photo", await shrink(file));
  if (groupId) {
    form.set("groupId", groupId);
    form.set("wholeGroup", "on");
  }
  try {
    const { error } = await uploadProductPhoto(form);
    return error ? errors[error] : null;
  } catch {
    return errors.upload;
  }
}

export function PhotoUpload({ productId, groupId, name }: { productId: string; groupId: string | null; name: string }) {
  const [wholeGroup, setWholeGroup] = useState(false);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-3">
      {groupId && (
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" checked={wholeGroup} onChange={(e) => setWholeGroup(e.target.checked)} /> на все варианты
        </label>
      )}
      <label className={`btn-outline cursor-pointer focus-within:ring-2 focus-within:ring-signal ${busy ? "opacity-50" : ""}`}>
        {busy ? "Загрузка…" : "Выбрать фото"}
        <input
          type="file"
          accept="image/*"
          disabled={busy}
          aria-label={`Фото: ${name}`}
          className="sr-only"
          onChange={async (e) => {
            const input = e.currentTarget;
            const file = input.files?.[0];
            if (!file) return;
            setBusy(true);
            setStatus((await send(productId, file, wholeGroup ? groupId : null)) ?? "Сохранено ✓");
            setBusy(false);
            input.value = "";
          }}
        />
      </label>
      <span role="status" className="text-sm">{status}</span>
    </div>
  );
}

export function BulkUpload() {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <section className="card flex flex-col gap-3 p-5">
      <h2 className="text-lg font-semibold">Много фото сразу</h2>
      <p className="text-sm text-muted-foreground">
        Назовите файлы по артикулу (он указан под названием товара) и выберите все вместе. Для электрики подойдёт и код поставщика без «EL-».
      </p>
      <input
        type="file"
        accept="image/*"
        multiple
        disabled={busy}
        aria-label="Фото с артикулами в названиях"
        className="text-sm"
        onChange={async (e) => {
          const input = e.currentTarget;
          const files = [...(input.files ?? [])];
          if (files.length === 0) return;
          setBusy(true);
          const failed: string[] = [];
          for (const [i, file] of files.entries()) {
            setStatus(`Загружаю ${i + 1} из ${files.length}…`);
            const id = await findBySku(file.name).catch(() => null);
            if (!id || (await send(id, file))) failed.push(file.name);
          }
          setStatus(`Сохранено: ${files.length - failed.length}.${failed.length ? ` Не загружены: ${failed.join(", ")}` : ""}`);
          setBusy(false);
          input.value = "";
        }}
      />
      <p role="status" className="text-sm">{status}</p>
    </section>
  );
}

/** Одно фото сразу на все найденные товары без фото. */
export function FoundUpload({ q, category, count }: { q: string; category: string; count: number }) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <section className="card flex flex-col gap-3 p-5">
      <h2 className="text-lg font-semibold">Одно фото на все найденные ({count})</h2>
      <p className="text-sm text-muted-foreground">
        Для одинаковых на вид товаров: например, найдите «саморез кровельный» и поставьте один снимок. Уже загруженные фото не заменяются.
      </p>
      <input
        type="file"
        accept="image/*"
        disabled={busy}
        aria-label="Фото для всех найденных товаров"
        className="text-sm"
        onChange={async (e) => {
          const input = e.currentTarget;
          const file = input.files?.[0];
          if (!file) return;
          if (!window.confirm(`Поставить это фото на ${count} товаров без фото?`)) {
            input.value = "";
            return;
          }
          setBusy(true);
          setStatus("Загружаю…");
          const form = new FormData();
          form.set("q", q);
          form.set("category", category);
          form.set("photo", await shrink(file));
          const res = await uploadForFound(form).catch(() => ({ error: "upload" as const, count: 0 }));
          setStatus(res.error ? errors[res.error] : `Фото поставлено на ${res.count} товаров ✓`);
          setBusy(false);
          input.value = "";
        }}
      />
      <p role="status" className="text-sm">{status}</p>
    </section>
  );
}
