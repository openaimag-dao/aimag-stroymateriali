import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container flex flex-col items-start gap-4 py-16">
      <h1 className="font-display text-3xl font-semibold tracking-tight">Страница не найдена</h1>
      <p className="max-w-[520px] text-steel-500">Возможно, товар снят с продажи или в ссылке опечатка. Найдите нужное в каталоге или пришлите нам список.</p>
      <div className="flex flex-wrap gap-3">
        <Link href="/catalog" className="btn-signal">В каталог</Link>
        <Link href="/spec" className="btn-outline">Загрузить спецификацию</Link>
      </div>
    </div>
  );
}
