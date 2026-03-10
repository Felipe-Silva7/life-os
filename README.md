# Life OS - Personal Organization System

Sistema modular de organização pessoal construído com React, Vite, Tailwind CSS e Supabase.

## Stack Tecnológica
- **Frontend:** React + Vite + TypeScript
- **Estilização:** Tailwind CSS + Lucide Icons
- **Backend/DB:** Supabase (Auth + Postgres)
- **Gerenciamento de Estado:** React Query (TanStack Query)
- **Routing:** React Router DOM
- **PWA:** Vite PWA Plugin

## Módulos Implementados
1. **Dashboard:** Visão geral financeira e atalhos.
2. **Gestão de Veículos:** CRUD de veículos, logs de manutenção/abastecimento, alertas de troca de óleo.
3. **Saúde & Bio-hacking:** Checklist diário de hábitos, registro de atividades físicas, streaks.
4. **Biblioteca:** Gestão de leitura (fila, lendo, lidos), avaliações e progresso.

## Configuração Inicial

### 1. Variáveis de Ambiente
Renomeie `.env.example` para `.env.local` e adicione suas credenciais do Supabase:

```env
VITE_SUPABASE_URL=sua_url_supabase
VITE_SUPABASE_ANON_KEY=sua_anon_key
```

### 2. Banco de Dados (Supabase)
Execute o script `init_schema.sql` no Editor SQL do seu projeto Supabase para criar:
- Tabelas (profiles, vehicles, vehicle_logs, health_habits, health_activities, library)
- Políticas de Segurança (RLS)
- Triggers (criação automática de profile)

### 3. Instalação e Execução

```bash
# Instalar dependências
npm install

# Rodar em desenvolvimento
npm run dev
```

## Estrutura do Projeto (Clean Architecture)

```
src/
├── components/     # Componentes globais (UI, Layout, AuthGuard)
├── context/        # Contextos globais (AuthContext)
├── features/       # Módulos funcionais (Dashboard, Vehicles, Health, Library)
│   └── [feature]/
│       ├── components/ # Componentes específicos da feature
│       ├── pages/      # Páginas da feature
│       ├── hooks/      # Hooks (React Query)
│       └── utils/      # Lógica auxiliar
├── services/       # Comunicação com Supabase (API calls)
├── lib/            # Configurações de bibliotecas (supabaseClient)
├── types/          # Definições de tipos TypeScript e Database
└── routes/         # (Opcional) Configurações de rotas
```

## Funcionalidades PWA
O app é instalável em dispositivos móveis. Build para produção gera o Service Worker.

```bash
npm run build
```
