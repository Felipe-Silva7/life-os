-- ==============================================================================
-- LIFE OS - EXPANDED SCHEMA MIGRATION
-- Módulos: Financeiro, Academia & Treinos, Biblioteca & Leituras, Hábitos & Notificações
-- ==============================================================================

-- 1. EXTENSÃO DOS HÁBITOS DE SAÚDE (Whey, Água, Leitura)
do $$
begin
    if not exists (select 1 from information_schema.columns where table_name = 'health_habits' and column_name = 'whey') then
        alter table public.health_habits add column whey boolean default false;
    end if;

    if not exists (select 1 from information_schema.columns where table_name = 'health_habits' and column_name = 'agua_litros') then
        alter table public.health_habits add column agua_litros numeric(3,1) default 0;
    end if;

    if not exists (select 1 from information_schema.columns where table_name = 'health_habits' and column_name = 'leitura_feita') then
        alter table public.health_habits add column leitura_feita boolean default false;
    end if;

    if not exists (select 1 from information_schema.columns where table_name = 'health_habits' and column_name = 'notas') then
        alter table public.health_habits add column notas text;
    end if;

    if not exists (select 1 from pg_constraint where conname = 'health_habits_user_id_data_key') then
        alter table public.health_habits add constraint health_habits_user_id_data_key unique (user_id, data);
    end if;
end $$;

-- 2. MÓDULO FINANCEIRO
-- Tabela de Gastos Fixos & Recorrentes
create table if not exists public.financial_fixed_expenses (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  nome text not null,
  categoria text not null,
  valor numeric(10,2) not null check (valor >= 0),
  frequencia text not null default 'mensal' check (frequencia in ('mensal', 'semanal', 'anual')),
  dia_vencimento integer not null check (dia_vencimento between 1 and 31),
  ativo boolean default true not null,
  observacoes text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.financial_fixed_expenses enable row level security;

create policy "Users can crud own fixed expenses" on financial_fixed_expenses
  for all using (auth.uid() = user_id);

-- Tabela de Transações Financeiras (Entradas e Saídas)
create table if not exists public.financial_transactions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  descricao text not null,
  valor numeric(10,2) not null check (valor > 0),
  tipo text not null check (tipo in ('receita', 'despesa')),
  categoria text not null,
  data date not null default current_date,
  status text not null default 'pago' check (status in ('pago', 'pendente', 'agendado')),
  metodo_pagamento text default 'pix' check (metodo_pagamento in ('pix', 'cartao_credito', 'cartao_debito', 'dinheiro', 'boleto', 'outro')),
  fixed_expense_id uuid references public.financial_fixed_expenses on delete set null,
  vehicle_log_id uuid references public.vehicle_logs on delete set null,
  observacoes text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.financial_transactions enable row level security;

create policy "Users can crud own financial transactions" on financial_transactions
  for all using (auth.uid() = user_id);

-- 3. MÓDULO DE ACADEMIA & TREINOS
-- Tabela de Fichas de Treino (Workout Plans / Splits)
create table if not exists public.gym_workout_plans (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  nome text not null, -- Ex: "Treino A - Peito & Tríceps"
  descricao text,
  dia_semana text, -- Ex: "Segunda-feira"
  ativo boolean default true not null,
  ordem integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.gym_workout_plans enable row level security;

create policy "Users can crud own workout plans" on gym_workout_plans
  for all using (auth.uid() = user_id);

-- Tabela de Exercícios de Cada Ficha
create table if not exists public.gym_exercises (
  id uuid default gen_random_uuid() primary key,
  workout_plan_id uuid references public.gym_workout_plans on delete cascade not null,
  user_id uuid references auth.users not null,
  nome text not null,
  grupo_muscular text not null, -- Peito, Costas, Pernas, Ombros, Bíceps, Tríceps, Abdômen, Trapézio, Panturrilha, Cardio
  series integer default 4 check (series > 0),
  repeticoes text default '10-12',
  carga_padrao numeric(6,2) default 0, -- em kg
  descanso_segundos integer default 60,
  observacoes text,
  ordem integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.gym_exercises enable row level security;

create policy "Users can crud own gym exercises" on gym_exercises
  for all using (auth.uid() = user_id);

-- Tabela de Sessões de Treino Realizadas
create table if not exists public.gym_workout_sessions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  workout_plan_id uuid references public.gym_workout_plans on delete set null,
  workout_name text not null,
  data date not null default current_date,
  duracao_minutos integer default 0,
  observacoes text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.gym_workout_sessions enable row level security;

create policy "Users can crud own workout sessions" on gym_workout_sessions
  for all using (auth.uid() = user_id);

-- Tabela de Logs de Séries/Cargas por Exercício na Sessão
create table if not exists public.gym_workout_logs (
  id uuid default gen_random_uuid() primary key,
  session_id uuid references public.gym_workout_sessions on delete cascade not null,
  exercise_id uuid references public.gym_exercises on delete set null,
  user_id uuid references auth.users not null,
  exercise_name text not null,
  serie_numero integer not null,
  repeticoes integer not null,
  carga_kg numeric(6,2) not null default 0,
  rpe integer check (rpe between 1 and 10),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.gym_workout_logs enable row level security;

create policy "Users can crud own workout logs" on gym_workout_logs
  for all using (auth.uid() = user_id);

-- Tabela de Medidas Corporais e Evolução Física
create table if not exists public.gym_body_measurements (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  data date not null default current_date,
  peso numeric(5,2) not null check (peso > 0),
  gordura_percentual numeric(4,2),
  braco_direito numeric(4,2),
  braco_esquerdo numeric(4,2),
  peitoral numeric(5,2),
  cintura numeric(5,2),
  coxa_direita numeric(5,2),
  coxa_esquerda numeric(5,2),
  observacoes text,
  foto_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.gym_body_measurements enable row level security;

create policy "Users can crud own body measurements" on gym_body_measurements
  for all using (auth.uid() = user_id);

-- 4. MÓDULO DE BIBLIOTECA & LEITURAS AVANÇADAS
-- Tabela de Sessões Diárias de Leitura
create table if not exists public.reading_sessions (
  id uuid default gen_random_uuid() primary key,
  book_id uuid references public.library on delete cascade not null,
  user_id uuid references auth.users not null,
  data date not null default current_date,
  paginas_lidas integer not null check (paginas_lidas > 0),
  pagina_inicial integer,
  pagina_final integer,
  duracao_minutos integer,
  notas text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.reading_sessions enable row level security;

create policy "Users can crud own reading sessions" on reading_sessions
  for all using (auth.uid() = user_id);

-- Tabela de Citações, Destaques e Aprendizados
create table if not exists public.reading_quotes (
  id uuid default gen_random_uuid() primary key,
  book_id uuid references public.library on delete cascade not null,
  user_id uuid references auth.users not null,
  texto text not null,
  pagina integer,
  capitulo text,
  favorito boolean default false not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.reading_quotes enable row level security;

create policy "Users can crud own reading quotes" on reading_quotes
  for all using (auth.uid() = user_id);

-- 5. MÓDULO DE CONFIGURAÇÕES DE NOTIFICAÇÕES & LEMBRETES
create table if not exists public.user_notifications_settings (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null unique,
  notificacoes_ativas boolean default true not null,
  hora_creatina text default '09:00',
  hora_whey text default '18:00',
  hora_treino text default '07:00',
  hora_leitura text default '21:00',
  aviso_contas boolean default true not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.user_notifications_settings enable row level security;

create policy "Users can crud own notification settings" on user_notifications_settings
  for all using (auth.uid() = user_id);

-- 6. MÓDULO DE OBJETIVOS FINANCEIROS & COFRINHOS (PIGGY BANK)
create table if not exists public.financial_goals (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  titulo text not null, -- Ex: "Comprar bicicleta nova"
  descricao text,
  valor_alvo numeric(10,2) not null check (valor_alvo > 0),
  valor_atual numeric(10,2) default 0 not null check (valor_atual >= 0),
  data_alvo date, -- Deadline / prazo desejado
  cor text default '#6366f1',
  icone text default 'Target',
  status text not null default 'em_progresso' check (status in ('em_progresso', 'concluido', 'pausado')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.financial_goals enable row level security;

create policy "Users can crud own financial goals" on financial_goals
  for all using (auth.uid() = user_id);

-- Tabela de Histórico de Entradas e Saídas do Cofrinho (Aportes e Resgates)
create table if not exists public.financial_goal_transactions (
  id uuid default gen_random_uuid() primary key,
  goal_id uuid references public.financial_goals on delete cascade not null,
  user_id uuid references auth.users not null,
  tipo text not null check (tipo in ('deposito', 'resgate')),
  valor numeric(10,2) not null check (valor > 0),
  data date not null default current_date,
  observacoes text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.financial_goal_transactions enable row level security;

create policy "Users can crud own financial goal transactions" on financial_goal_transactions
  for all using (auth.uid() = user_id);
