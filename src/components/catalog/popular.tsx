import Link from "next/link";
import { getSupabase } from "@/lib/supabase/server";
import { getProductImages } from "@/lib/product-images";
import { ProductImage } from "@/components/catalog/product-image";
import { AddToCart } from "@/components/cart/add-to-cart";
import { formatTenge } from "@/lib/money";

/** Ходовые позиции на главной. Снятые с продажи просто не показываются. */
const SKUS = [
  "MKT-CEM-M500-50",
  "MKT-ARM-A500C-12",
  "MKT-GKL-KNAUF-12.5",
  "MKT-ROTBAND-30",
  "MKT-PN-C8-040-ZN",
  "MKT-MT-045-PE-8017",
  "MKT-MW-KNAUF-50",
  "MKT-VVGNG-3X2.5",
];

type Row = { id: string; sku: string; name: string; unit: string; price_kzt: number; in_stock: boolean; lead_time_days: number | null };

export async function Popular() {
  const supabase = await getSupabase();
  if (!supabase) return null;
  const { data } = await supabase.rpc("catalog_products_by_sku", { p_skus: SKUS });
  const rows = ((data ?? []) as Row[]).sort((a, b) => SKUS.indexOf(a.sku) - SKUS.indexOf(b.sku));
  if (rows.length === 0) return null;
  const images = await getProductImages(rows.map((r) => r.id));

  return (
    <section aria-labelledby="popular-h" className="container pb-12 pt-4">
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="popular-h" className="font-display text-3xl font-semibold tracking-tight">Ходовые позиции</h2>
        <span className="text-sm text-muted-foreground">Цены с НДС</span>
      </div>
      {/* на телефоне — лента вбок, чтобы не растягивать главную */}
      <div className="-mx-6 flex snap-x scroll-px-6 gap-3 overflow-x-auto px-6 pb-2 md:mx-0 md:grid md:grid-cols-[repeat(auto-fill,minmax(250px,1fr))] md:gap-4 md:overflow-visible md:p-0">
        {rows.map((p) => (
          <article key={p.id} className="card flex w-[78%] shrink-0 snap-start flex-col gap-3 p-4 md:w-auto">
            <Link href={`/product/${p.id}`} className="flex flex-col gap-3">
              <ProductImage name={p.name} path={images.get(p.id)} className="aspect-[2/1] w-full rounded-lg md:aspect-[4/3]" sizes="(max-width: 768px) 45vw, 280px" />
              <h3 className="text-[15px] font-semibold leading-snug">{p.name}</h3>
            </Link>
            <div className="mt-auto flex flex-col gap-2.5">
              <span className="text-xl font-bold tabular-nums">
                {formatTenge(Number(p.price_kzt))}
                <span className="text-sm font-medium text-muted-foreground">/{p.unit}</span>
              </span>
              {p.in_stock ? (
                <span className="badge self-start bg-emerald-50 text-emerald-800">На складе</span>
              ) : (
                <span className="badge self-start bg-amber-50 text-amber-900">Под заказ{p.lead_time_days ? ` · ${p.lead_time_days} дн.` : ""}</span>
              )}
              <AddToCart productId={p.id} name={p.name} unit={p.unit} priceKzt={Number(p.price_kzt)} />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
