import Image from "next/image";
import { categoryPhotos } from "@/config/category-photos";

/** Фото раздела; декоративное — название раздела стоит рядом. */
export function CategoryPhoto({ slug }: { slug: string }) {
  if (!categoryPhotos[slug]) return null;
  return (
    <Image
      src={`/categories/${slug}.jpg`}
      alt=""
      width={640}
      height={360}
      sizes="(max-width: 640px) 100vw, 400px"
      className="aspect-video w-full object-cover"
    />
  );
}
