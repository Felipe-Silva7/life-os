-- Atualização da Tabela Vehicles
-- Adicionar colunas se não existirem

do $$
begin
    if not exists (select 1 from information_schema.columns where table_name = 'vehicles' and column_name = 'image_url') then
        alter table public.vehicles add column image_url text;
    end if;

    if not exists (select 1 from information_schema.columns where table_name = 'vehicles' and column_name = 'cor') then
        alter table public.vehicles add column cor text;
    end if;

    if not exists (select 1 from information_schema.columns where table_name = 'vehicles' and column_name = 'ano') then
        alter table public.vehicles add column ano integer;
    end if;
end $$;
