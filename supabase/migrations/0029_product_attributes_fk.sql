-- Прямая связь product_attributes → attributes: без неё API не может выбрать код характеристики вместе с товаром,
-- и разделы каталога не открывались у вошедших пользователей.
alter table product_attributes
  add constraint product_attributes_attribute_id_fkey foreign key (attribute_id) references attributes(id) on delete cascade;
notify pgrst, 'reload schema';
