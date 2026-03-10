-- Habilitar a extensão pgcrypto se necessário (geralmente já vem habilitada)
-- create extension if not exists "pgcrypto";

-- Tabela de Perfis (Profiles)
create table public.profiles (
  id uuid references auth.users not null primary key,
  email text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.profiles enable row level security;

create policy "Users can view own profile" on profiles
  for select using (auth.uid() = id);

create policy "Users can update own profile" on profiles
  for update using (auth.uid() = id);

-- Trigger para criar perfil automaticamente ao cadastrar usuário
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Tabela de Veículos (Vehicles)
create table public.vehicles (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  nome text not null,
  marca text,
  placa text,
  tipo text check (tipo in ('moto', 'carro', 'outro')),
  odometro integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.vehicles enable row level security;

create policy "Users can crud own vehicles" on vehicles
  for all using (auth.uid() = user_id);

-- Tabela de Registros de Veículos (Vehicle Logs)
create table public.vehicle_logs (
  id uuid default gen_random_uuid() primary key,
  vehicle_id uuid references public.vehicles on delete cascade not null,
  user_id uuid references auth.users not null, -- Desnormalizado para facilitar RLS
  tipo text check (tipo in ('abastecimento', 'manutencao', 'troca_oleo')),
  data date not null default current_date,
  km integer,
  valor numeric(10,2),
  observacoes text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.vehicle_logs enable row level security;

create policy "Users can crud own vehicle logs" on vehicle_logs
  for all using (auth.uid() = user_id);

-- Trigger para atualizar odômetro do veículo automaticamente ao inserir log? 
-- (Opcional, mas útil. Deixarei para lógica de aplicação por enquanto para simplificar)

-- Tabela de Hábitos de Saúde (Health Habits)
create table public.health_habits (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  data date not null default current_date,
  creatina boolean default false,
  treino boolean default false,
  pedal boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(user_id, data)
);

alter table public.health_habits enable row level security;

create policy "Users can crud own health habits" on health_habits
  for all using (auth.uid() = user_id);

-- Tabela de Atividades Físicas (Health Activities - Pedal, etc)
create table public.health_activities (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  data date not null default current_date,
  tipo text default 'pedal',
  km numeric(10,2),
  tempo integer, -- em minutos
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.health_activities enable row level security;

create policy "Users can crud own health activities" on health_activities
  for all using (auth.uid() = user_id);

-- Tabela de Biblioteca (Library)
create table public.library (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  titulo text not null,
  autor text,
  capa_url text,
  status text check (status in ('fila_espera', 'lendo', 'finalizado')),
  progresso_percentual integer default 0 check (progresso_percentual between 0 and 100),
  avaliacao integer check (avaliacao between 1 and 5),
  aprendizados text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.library enable row level security;

create policy "Users can crud own library" on library
  for all using (auth.uid() = user_id);
