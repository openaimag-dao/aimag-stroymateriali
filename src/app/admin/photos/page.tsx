import { requireStaff } from "@/lib/staff";
import { ProductImage } from "@/components/catalog/product-image";
import { uploadProductPhoto } from "./actions";

const errors: Record<string, string> = {
  file: "Выберите файл.",
  format: "Нужен JPG, PNG или WEBP до 3 МБ.",
  upload: "Не удалось сохранить фото. Попробуйте ещё раз.",
};

export default async function PhotosPage({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireStaff();
  const { data } = await supabase
    .from("products")
    .select("id, sku, name, group_id, image_path")
    .eq("is_active", true)
    .order("name")
    .limit(1000);
  // сначала товары без фото
  const list = [...(data ?? [])].sort((a, b) => Number(Boolean(a.image_path)) - Number(Boolean(b.image_path)));
  const without = list.filter((p) => !p.image_path).length;

  return (
    <>
      <div>
        <h1 className="font-display text-2xl font-semibold">Фото товаров</h1>
        <p className="text-sm text-muted-foreground">
          Без фото: {without} из {list.length}. Пока фото нет, на сайте показывается рисунок. Загружайте свои снимки или фото от
          поставщика, на использование которых у вас есть разрешение. JPG, PNG или WEBP до 3 МБ.
        </p>
      </div>
      {sp.error && <p role="alert" className="card border-red-300 p-4 text-red-700">{errors[sp.error] ?? errors.upload}</p>}
      {sp.saved && <p role="status" className="card border-emerald-300 p-4 text-emerald-800">Фото сохранено.</p>}
      <ul className="flex flex-col gap-3">
        {list.map((p) => (
          <li key={p.id} className="card flex flex-wrap items-center gap-4 p-4">
            <ProductImage name={p.name} path={p.image_path} className="h-[72px] w-24 rounded-lg" />
            <div className="min-w-0 flex-[1_1_220px]">
              <div className="font-semibold">{p.name}</div>
              <div className="text-[13px] text-muted-foreground">{p.sku}</div>
            </div>
            <form action={uploadProductPhoto} className="flex flex-wrap items-center gap-3">
              <input type="hidden" name="productId" value={p.id} />
              <input type="hidden" name="groupId" value={p.group_id ?? ""} />
              <input type="file" name="photo" required accept="image/jpeg,image/png,image/webp" aria-label={`Фото: ${p.name}`} className="max-w-[240px] text-sm" />
              {p.group_id && (
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="wholeGroup" /> на все варианты
                </label>
              )}
              <button type="submit" className="btn-outline">Загрузить</button>
            </form>
          </li>
        ))}
      </ul>
    </>
  );
}
