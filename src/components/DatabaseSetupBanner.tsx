import { useState } from 'react'
import { Database, Copy, Check, ChevronDown, ChevronUp, AlertTriangle } from 'lucide-react'
import { useMonthlyDashboard } from '../features/finance/hooks/useFinance'
import { useWorkoutPlans } from '../features/gym/hooks/useGym'

export function DatabaseSetupBanner() {
  const [copied, setCopied] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  const { data: financeSummary, isError: isFinanceError } = useMonthlyDashboard(
    new Date().toISOString().substring(0, 7)
  )
  const { data: workoutPlans, isError: isGymError } = useWorkoutPlans()

  // Se o usuário dispensou ou não há indício de erro
  if (dismissed) return null

  const sqlScript = `-- ==============================================================================
-- LIFE OS - EXPANDED SCHEMA MIGRATION
-- Módulos: Financeiro, Academia & Treinos, Biblioteca & Leituras, Hábitos, Objetivos & Notificações
-- ==============================================================================

-- 1. HÁBITOS DE SAÚDE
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
create policy "Users can crud own fixed expenses" on financial_fixed_expenses for all using (auth.uid() = user_id);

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
create policy "Users can crud own financial transactions" on financial_transactions for all using (auth.uid() = user_id);

-- 3. MÓDULO DE ACADEMIA & TREINOS
create table if not exists public.gym_workout_plans (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  nome text not null,
  descricao text,
  dia_semana text,
  ativo boolean default true not null,
  ordem integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.gym_workout_plans enable row level security;
create policy "Users can crud own workout plans" on gym_workout_plans for all using (auth.uid() = user_id);

create table if not exists public.gym_exercises (
  id uuid default gen_random_uuid() primary key,
  workout_plan_id uuid references public.gym_workout_plans on delete cascade not null,
  user_id uuid references auth.users not null,
  nome text not null,
  grupo_muscular text not null,
  series integer default 4 check (series > 0),
  repeticoes text default '10-12',
  carga_padrao numeric(6,2) default 0,
  descanso_segundos integer default 60,
  observacoes text,
  ordem integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.gym_exercises enable row level security;
create policy "Users can crud own gym exercises" on gym_exercises for all using (auth.uid() = user_id);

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
create policy "Users can crud own workout sessions" on gym_workout_sessions for all using (auth.uid() = user_id);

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
create policy "Users can crud own workout logs" on gym_workout_logs for all using (auth.uid() = user_id);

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
create policy "Users can crud own body measurements" on gym_body_measurements for all using (auth.uid() = user_id);

-- 4. MÓDULO DE BIBLIOTECA & LEITURAS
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
create policy "Users can crud own reading sessions" on reading_sessions for all using (auth.uid() = user_id);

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
create policy "Users can crud own reading quotes" on reading_quotes for all using (auth.uid() = user_id);

-- 5. OBJETIVOS FINANCEIROS & COFRINHOS
create table if not exists public.financial_goals (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  titulo text not null,
  descricao text,
  valor_alvo numeric(10,2) not null check (valor_alvo > 0),
  valor_atual numeric(10,2) default 0 not null check (valor_atual >= 0),
  data_alvo date,
  cor text default '#6366f1',
  icone text default 'Target',
  status text not null default 'em_progresso' check (status in ('em_progresso', 'concluido', 'pausado')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.financial_goals enable row level security;
create policy "Users can crud own financial goals" on financial_goals for all using (auth.uid() = user_id);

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
create policy "Users can crud own financial goal transactions" on financial_goal_transactions for all using (auth.uid() = user_id);`

  const handleCopy = () => {
    navigator.clipboard.writeText(sqlScript)
    setCopied(true)
    setTimeout(() => setCopied(false), 3000)
  }

  return (
    <div className="bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/30 rounded-2xl p-4 text-white space-y-3 no-print animate-in fade-in">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 shrink-0 mt-0.5">
            <Database size={18} />
          </div>
          <div>
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              Configuração Inicial do Banco de Dados (Supabase)
            </h3>
            <p className="text-xs text-gray-300 mt-0.5 leading-relaxed">
              Para habilitar o módulo financeiro, treinos, biblioteca e cofrinhos, execute o script SQL de migração no <strong>SQL Editor</strong> do seu Supabase.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleCopy}
            className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-black font-bold text-xs rounded-xl flex items-center gap-1.5 transition-all shadow-md shadow-amber-500/20"
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? 'Copiado!' : 'Copiar SQL'}
          </button>
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="p-1.5 text-gray-400 hover:text-white rounded-lg transition-colors"
            title="Ver/Ocultar SQL"
          >
            {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="space-y-2 pt-2 border-t border-amber-500/20">
          <div className="flex justify-between items-center text-[11px] text-gray-400">
            <span>Passo a Passo: Abra o Supabase &gt; SQL Editor &gt; Cole o script abaixo &gt; Clique em "Run"</span>
          </div>
          <pre className="bg-black/60 p-3 rounded-xl text-[11px] font-mono text-gray-300 overflow-x-auto max-h-48 border border-white/5">
            {sqlScript}
          </pre>
        </div>
      )}
    </div>
  )
}
