"use client";

import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { useCart } from "./cart-provider";

export function CartLink({ compact = false }: { compact?: boolean }) {
  const { count } = useCart();
  return (
    <Link
      href="/cart"
      className={compact ? "relative flex h-11 w-11 items-center justify-center rounded-lg border border-input" : "inline-flex items-center gap-1.5 hover:text-signal-800"}
    >
      {compact ? (
        <>
          <ShoppingCart className="h-[18px] w-[18px]" aria-hidden="true" />
          <span className="sr-only">Корзина</span>
        </>
      ) : (
        "Корзина"
      )}
      {count > 0 && (
        <span className={`${compact ? "absolute -right-2 -top-2 " : ""}inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-signal px-1.5 text-xs font-bold text-steel-900`}>
          {count}
          <span className="sr-only"> позиций</span>
        </span>
      )}
    </Link>
  );
}
