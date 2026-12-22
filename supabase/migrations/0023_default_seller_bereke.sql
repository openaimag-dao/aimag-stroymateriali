-- Новые КП и счета по умолчанию выставляются от ИП Bereke (код 'bereke').
-- Менеджер по-прежнему может сменить поставщика в карточке КП. Реквизиты хранятся только в базе.
do $$
declare f regprocedure; d text;
begin
  foreach f in array array['create_quote(jsonb,text,text,text)', 'quote_for_company(uuid,jsonb,text,text,text,text)']::regprocedure[] loop
    d := pg_get_functiondef(f);
    if position('code = ''aimag''' in d) = 0 then
      raise exception 'default seller not found in %', f;
    end if;
    execute replace(d, 'code = ''aimag''', 'code = ''bereke''');
  end loop;
end $$;
