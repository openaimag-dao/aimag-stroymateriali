"use client";

import { useEffect, useState, type RefObject } from "react";

/** Панель внизу экрана телефона: видна, пока основной блок действия не на экране. */
export function StickyBar({ watch, children }: { watch: RefObject<Element | null>; children: React.ReactNode }) {
  const [hidden, setHidden] = useState(true);
  useEffect(() => {
    const el = watch.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setHidden(entry.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, [watch]);
  if (hidden) return null;
  return (
    // справа оставлено место под круглую кнопку WhatsApp
    <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t bg-white py-3 pl-4 pr-[84px] shadow-[0_-4px_16px_rgba(0,0,0,0.08)] lg:hidden"
      style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom, 0px))" }}
    >
      {children}
    </div>
  );
}
