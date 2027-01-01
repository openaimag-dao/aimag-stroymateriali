"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Check } from "lucide-react";
import { useCart } from "./cart-provider";
import { QtyInput } from "./qty-input";
import { StickyBar } from "@/components/layout/sticky-bar";
import { formatTenge } from "@/lib/money";
import { itemOrderMessage, waLink, type Tier } from "@/lib/whatsapp";
import { siteUrl } from "@/config/site";

type Props = { productId: string; name: string; unit: string; priceKzt: number; defaultQty?: number; tiers?: Tier[]; sticky?: boolean; compact?: boolean };

export function AddToCart({ productId, name, unit, priceKzt, defaultQty = 1, tiers = [], sticky = false, compact = false }: Props) {
  const { add, items } = useCart();
  const inCart = items.find((i) => i.productId === productId);
  const [qty, setQty] = useState(defaultQty);
  const [added, setAdded] = useState(false);
  const inputId = `qty-${productId}`;
  const buttonRef = useRef<HTMLButtonElement>(null);

  function addToCart() {
    add({ productId, name, unit, priceKzt, qty });
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  }

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <label htmlFor={inputId} className={compact ? "sr-only md:not-sr-only md:text-[13px] md:text-muted-foreground" : "text-[13px] text-muted-foreground"}>
        Кол-во, {unit}
      </label>
      <QtyInput id={inputId} value={qty} onChange={setQty} className={compact ? "field w-20 md:w-24" : undefined} />
      <button ref={buttonRef} type="button" className="btn-signal whitespace-nowrap" onClick={addToCart}>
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
        // в списках на телефоне кнопки нет: она есть на странице товара и плавающая внизу
        className={compact ? "btn-outline hidden whitespace-nowrap md:inline-flex" : "btn-outline whitespace-nowrap"}
      >
        Заказать в WhatsApp
      </a>
      {inCart && (
        <Link href="/cart" className="w-full text-sm font-semibold underline underline-offset-4">
          В корзине {inCart.qty.toLocaleString("ru-RU")} {unit} — перейти
        </Link>
      )}
      {sticky && (
        <StickyBar watch={buttonRef}>
          <span className="flex min-w-0 flex-col">
            <span className="font-bold tabular-nums">
              {formatTenge(priceKzt)}
              <span className="text-[13px] font-medium text-muted-foreground">/{unit}</span>
            </span>
            {inCart && (
              <Link href="/cart" className="truncate text-[13px] font-semibold underline underline-offset-4">
                В корзине {inCart.qty.toLocaleString("ru-RU")} {unit}
              </Link>
            )}
          </span>
          <button type="button" className="btn-signal whitespace-nowrap" onClick={addToCart}>
            {added ? "Добавлено" : "В корзину"}
          </button>
        </StickyBar>
      )}
    </div>
  );
}
