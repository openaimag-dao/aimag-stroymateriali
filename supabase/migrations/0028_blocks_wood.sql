-- Два новых раздела каталога.
insert into categories (slug, name, markup_pct, sort) values
  ('blocks', 'Стеновые материалы и инертные', 20, 9),
  ('wood',   'Пиломатериалы и плиты',         20, 10)
on conflict (slug) do nothing;
