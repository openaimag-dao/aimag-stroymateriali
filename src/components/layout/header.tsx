import Link from "next/link";
import { Phone, Search } from "lucide-react";
import { Logo } from "./logo";
import { CartLink } from "@/components/cart/cart-link";
import { CatalogMenu } from "./catalog-menu";
import { getCatalogMenu } from "@/lib/catalog-menu";
import { getUser } from "@/lib/supabase/server";
import { isStaff } from "@/lib/staff";
import { siteConfig } from "@/config/site";

export async function Header() {
  const user = await getUser();
  const staff = user ? await isStaff() : false;
  const menu = await getCatalogMenu();
  return (
    <header className="border-b bg-white">
      <div className="container flex flex-wrap items-center gap-x-5 gap-y-2.5 py-3 md:py-3.5">
        <Logo />
        <div className="ml-auto flex items-center gap-2 md:order-last md:ml-0">
          <a href={siteConfig.phoneHref} aria-label={`Позвонить ${siteConfig.phone}`} className="flex h-11 w-11 items-center justify-center rounded-lg border border-input md:hidden">
            <Phone className="h-[18px] w-[18px]" aria-hidden="true" />
          </a>
          <span className="md:hidden">
            <CartLink compact />
          </span>
          {user ? (
            <Link href="/account" className="font-semibold hover:text-signal-800">Кабинет</Link>
          ) : (
            <Link href="/login" className="btn-signal px-3.5 md:px-5">
              Войти<span className="-ml-1 hidden sm:inline">по БИН</span>
            </Link>
          )}
        </div>
        <div className="order-last flex min-w-0 flex-[1_1_100%] items-center gap-2.5 md:order-none md:flex-[1_1_300px]">
        <CatalogMenu sections={menu} />
        <form action="/catalog" role="search" className="flex min-w-0 flex-1">
          <label htmlFor="q" className="sr-only">
            Поиск по каталогу
          </label>
          <input
            id="q"
            name="q"
            type="search"
            placeholder="Кабель ВВГ, минвата, профлист…"
            className="field rounded-r-none border-r-0"
          />
          <button type="submit" aria-label="Найти" className="flex h-11 w-[52px] items-center justify-center rounded-r-lg bg-steel-900 text-white">
            <Search className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
        </form>
        </div>
        <nav aria-label="Основное меню" className="order-last -mx-1 flex w-full items-center gap-x-5 overflow-x-auto whitespace-nowrap px-1 py-1 text-[15px] font-medium md:order-none md:mx-0 md:w-auto md:flex-wrap md:gap-y-1.5 md:overflow-visible md:p-0">
          <Link href="/spec" className="hover:text-signal-800">Спецификация</Link>
          <Link href="/calc" className="hover:text-signal-800">Калькуляторы</Link>
          <span className="hidden md:inline">
            <CartLink />
          </span>
          <a href={siteConfig.phoneHref} className="hidden whitespace-nowrap font-semibold xl:inline">{siteConfig.phone}</a>
          {staff && <Link href="/admin" className="font-semibold text-signal-800">Админка</Link>}
        </nav>
      </div>
    </header>
  );
}
