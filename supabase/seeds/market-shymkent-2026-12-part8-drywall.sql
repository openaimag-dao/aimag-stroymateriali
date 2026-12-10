-- Комплектующие для гипсокартона (декабрь 2026). НЕ миграция.
-- Правила как в market-shymkent-2026-11.sql: средние открытые цены с НДС по Шымкенту/РК, округление до 10 ₸,
-- цены закреплены, «под заказ, 3 дня». Вес единицы — для расчёта доставки.
begin;
create temp table seed (sku text, cat text, name text, spec text, unit text, price numeric, weight numeric) on commit drop;

insert into seed values
-- Knauf Фуген 25 кг: 3 600 / 2 400 / 4 690 (Шымкент) / 4 340 (Шымкент) / 3 600 → 3 730
('MKT-FUGEN-25','dry-mixes','Шпаклёвка гипсовая Knauf Фуген, 25 кг','Для швов ГКЛ с серпянкой и выравнивания','мешок',3730,25),
-- Vetonit LR+ 20 кг: 8 220 / 5 050 / 8 190 / 5 500 → 6 740 (3 093 — разовая скидка, не учтена)
('MKT-VETONIT-LR-20','dry-mixes','Шпаклёвка финишная полимерная Vetonit LR+, 20 кг','Под покраску и обои, слой до 3 мм','мешок',6740,20),
-- Профиль ПН 28×27 3 м: 458 / 840 / 856 / 853 → 750
('MKT-PROF-PN2827-3','dry-mixes','Профиль направляющий ПН 28×27, 3 м','Оцинкованный, 0,5–0,6 мм, для каркаса стен и потолков','шт',750,1.0),
-- Подвес прямой 60×27: 25 / 60 / 93 / 56 → 60
('MKT-HANGER-6027','dry-mixes','Подвес прямой 60×27','Для крепления профиля ПП к стене и потолку','шт',60,0.05),
-- Серпянка 45 мм × 90 м: 1 750 / 1 504 / 1 830 / 1 380 / 1 568 → 1 610
('MKT-SERPYANKA-45-90','dry-mixes','Лента серпянка самоклеящаяся 45 мм × 90 м','Армирование швов гипсокартона','рулон',1610,0.25),
-- Саморез-клоп 3,5×9,5, ₸/кг: 3 320 / 3 814 / 2 482 → 3 210
('MKT-FIX-SCR-LN-3.5X9.5','screws','Саморез-клоп 3,5×9,5 мм, острый','Профиль к профилю, около 1 600 шт в 1 кг','кг',3210,1),
-- Саморез ГКЛ 3,5×35: цена за кг — как у 3,5×25 (740 ₸/кг, одна линейка)
('MKT-FIX-SCR-GKL-3.5X35','screws','Саморез гипсокартон-металл 3,5×35 мм, фосфатированный','Для второго слоя ГКЛ, около 650 шт в 1 кг','кг',740,1);

insert into products (sku, category_id, group_id, name, spec, unit, price_kzt, price_locked, in_stock, lead_time_days, is_active, import_batch, weight_kg)
select s.sku, c.id, null, s.name, s.spec, s.unit, s.price, true, false, 3, true, 'Рынок Шымкент, декабрь 2026 (ориентир)', s.weight
from seed s join categories c on c.slug = s.cat
on conflict (sku) do update set price_kzt = excluded.price_kzt, name = excluded.name, spec = excluded.spec,
  weight_kg = excluded.weight_kg, updated_at = now(), price_updated_at = now();
commit;
