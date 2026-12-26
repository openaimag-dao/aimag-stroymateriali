"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { useCart } from "./cart-provider";
import { itemOrderMessage, waLink, type Tier } from "@/lib/whatsapp";
import { siteUrl } from "@/config/site";

type Props = { productId: string; name: string; unit: string; priceKzt: number; defaultQty?: number; tiers?: Tier[] };

export function AddToCart({ productId, name, unit, priceKzt, defaultQty = 1, tiers = [] }: Props) {
  const { add } = useCart();
  const [qty, setQty] = useState(defaultQty);
  const [added, setAdded] = useState(false);
  const inputId = `qty-${productId}`;

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <label htmlFor={inputId} className="text-[13px] text-muted-foreground">
        Кол-во, {unit}
      </label>
      <input
        id={inputId}
        type="number"
        min={0.01}
        step="any"
        value={qty}
        onChange={(e) => setQty(Math.max(0.01, Math.round((Number(e.target.value) || 1) * 1000) / 1000))}
        className="field w-24"
      />
      <button
        type="button"
        className="btn-signal whitespace-nowrap"
        onClick={() => {
          add({ productId, name, unit, priceKzt, qty });
          setAdded(true);
          setTimeout(() => setAdded(false), 1500);
        }}
      >
        {added ? (
          <>
            <Check className="h-4 w-4" aria-hidden="true" /> Добавлено
          </>
        ) : (
          "В корзину"
        )}
      </button>
      <a
        href={waLink(itemOrderMessage({ name, unit, qty, priceKzt }, tiers, `${siteUrl}/product/${productId}`))}
        target="_blank"
        rel="noopener"
        className="btn-outline whitespace-nowrap"
      >
        Заказать в WhatsApp
      </a>
    </div>
  );
}
