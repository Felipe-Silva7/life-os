-- Limpar políticas existentes para evitar conflitos
drop policy if exists "Users can view own profile" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;
drop policy if exists "Users can insert own profile" on public.profiles;
drop policy if exists "Enable read access for own profile" on public.profiles;
drop policy if exists "Enable update for users based on email" on public.profiles;
drop policy if exists "Enable insert for authenticated users only" on public.profiles;

-- Habilitar RLS
alter table public.profiles enable row level security;

-- 1. Leitura: Usuário vê apenas o seu
create policy "Users can view own profile"
on public.profiles for select
using ( auth.uid() = id );

-- 2. Atualização: Usuário altera apenas o seu
create policy "Users can update own profile"
on public.profiles for update
using ( auth.uid() = id );

-- 3. Inserção: Usuário cria apenas com seu ID (Necessário para o Upsert funcionar na primeira vez)
create policy "Users can insert own profile"
on public.profiles for insert
with check ( auth.uid() = id );
