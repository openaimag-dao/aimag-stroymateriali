export type CategoryRow = { id: number; parent_id: number | null; slug: string; name: string };
export type GroupRow = { id: string; name: string; category_id: number };
export type MenuLink = { name: string; href: string };
export type MenuSection = { slug: string; name: string; icon: string; items: string; links: MenuLink[] };

/**
 * Разделы в порядке сайта. Ссылки внутри раздела — подразделы, а если их нет,
 * то группы товаров этого раздела (якорь на странице раздела).
 */
export function buildMenu(
  sections: { slug: string; name: string; icon: string; items: string }[],
  cats: CategoryRow[],
  groups: GroupRow[],
): MenuSection[] {
  return sections.map((s) => {
    const root = cats.find((c) => c.slug === s.slug && c.parent_id === null);
    const children = root ? cats.filter((c) => c.parent_id === root.id) : [];
    const links = children.length
      ? children.map((c) => ({ name: c.name, href: `/catalog/${c.slug}` }))
      : groups.filter((g) => g.category_id === root?.id).map((g) => ({ name: g.name, href: `/catalog/${s.slug}#g-${g.id}` }));
    return { slug: s.slug, name: s.name, icon: s.icon, items: s.items, links };
  });
}
