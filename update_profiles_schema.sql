-- Atualização da Tabela Profiles
-- Adicionar campos de perfil expandido

do $$
begin
    if not exists (select 1 from information_schema.columns where table_name = 'profiles' and column_name = 'nome') then
        alter table public.profiles add column nome text;
    end if;

    if not exists (select 1 from information_schema.columns where table_name = 'profiles' and column_name = 'avatar_url') then
        alter table public.profiles add column avatar_url text;
    end if;

    if not exists (select 1 from information_schema.columns where table_name = 'profiles' and column_name = 'bio') then
        alter table public.profiles add column bio text;
    end if;

    if not exists (select 1 from information_schema.columns where table_name = 'profiles' and column_name = 'telefone') then
        alter table public.profiles add column telefone text;
    end if;
end $$;
