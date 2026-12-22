import { requireStaff } from "@/lib/staff";
import { ProductImage } from "@/components/catalog/product-image";
import { BulkUpload, PhotoUpload } from "./photo-upload";

export default async function PhotosPage() {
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
          Без фото: {without} из {list.length}. Пока фото нет, на сайте показывается рисунок. Снимайте прямо с телефона — фото уменьшается
          само. Фото от поставщика используйте, только если он разрешил.
        </p>
      </div>
      <BulkUpload products={list.map((p) => ({ id: p.id, sku: p.sku }))} />
      <ul className="flex flex-col gap-3">
        {list.map((p) => (
          <li key={p.id} className="card flex flex-wrap items-center gap-4 p-4">
            <ProductImage name={p.name} path={p.image_path} className="h-[72px] w-24 rounded-lg" />
            <div className="min-w-0 flex-[1_1_220px]">
              <div className="font-semibold">{p.name}</div>
              <div className="text-[13px] text-muted-foreground">{p.sku}</div>
            </div>
            <PhotoUpload productId={p.id} groupId={p.group_id} name={p.name} />
          </li>
        ))}
      </ul>
    </>
  );
}
