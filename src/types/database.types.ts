export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string | null
          nome: string | null
          avatar_url: string | null
          bio: string | null
          telefone: string | null
          created_at: string
        }
        Insert: {
          id: string
          email?: string | null
          nome?: string | null
          avatar_url?: string | null
          bio?: string | null
          telefone?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          email?: string | null
          nome?: string | null
          avatar_url?: string | null
          bio?: string | null
          telefone?: string | null
          created_at?: string
        }
      }
      vehicles: {
        Row: {
          id: string
          user_id: string
          nome: string
          marca: string | null
          placa: string | null
          tipo: 'moto' | 'carro' | 'outro' | null
          odometro: number | null
          image_url: string | null
          cor: string | null
          ano: number | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          nome: string
          marca?: string | null
          placa?: string | null
          tipo?: 'moto' | 'carro' | 'outro' | null
          odometro?: number | null
          image_url?: string | null
          cor?: string | null
          ano?: number | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          nome?: string
          marca?: string | null
          placa?: string | null
          tipo?: 'moto' | 'carro' | 'outro' | null
          odometro?: number | null
          image_url?: string | null
          cor?: string | null
          ano?: number | null
          created_at?: string
        }
      }
      vehicle_logs: {
        Row: {
          id: string
          vehicle_id: string
          user_id: string
          tipo: 'abastecimento' | 'manutencao' | 'troca_oleo' | null
          data: string
          km: number | null
          valor: number | null
          observacoes: string | null
          created_at: string
        }
        Insert: {
          id?: string
          vehicle_id: string
          user_id: string
          tipo?: 'abastecimento' | 'manutencao' | 'troca_oleo' | null
          data?: string
          km?: number | null
          valor?: number | null
          observacoes?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          vehicle_id?: string
          user_id?: string
          tipo?: 'abastecimento' | 'manutencao' | 'troca_oleo' | null
          data?: string
          km?: number | null
          valor?: number | null
          observacoes?: string | null
          created_at?: string
        }
      }
      maintenances: {
        Row: {
          id: string
          vehicle_id: string
          user_id: string
          service_type: string
          description: string | null
          cost: number | null
          date: string
          location: string | null
          km: number | null
          invoice_url: string | null
          created_at: string
        }
        Insert: {
          id?: string
          vehicle_id: string
          user_id: string
          service_type: string
          description?: string | null
          cost?: number | null
          date?: string
          location?: string | null
          km?: number | null
          invoice_url?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          vehicle_id?: string
          user_id?: string
          service_type?: string
          description?: string | null
          cost?: number | null
          date?: string
          location?: string | null
          km?: number | null
          invoice_url?: string | null
          created_at?: string
        }
      }
      health_habits: {
        Row: {
          id: string
          user_id: string
          data: string
          creatina: boolean | null
          treino: boolean | null
          pedal: boolean | null
          whey: boolean | null
          agua_litros: number | null
          leitura_feita: boolean | null
          notas: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          data?: string
          creatina?: boolean | null
          treino?: boolean | null
          pedal?: boolean | null
          whey?: boolean | null
          agua_litros?: number | null
          leitura_feita?: boolean | null
          notas?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          data?: string
          creatina?: boolean | null
          treino?: boolean | null
          pedal?: boolean | null
          whey?: boolean | null
          agua_litros?: number | null
          leitura_feita?: boolean | null
          notas?: string | null
          created_at?: string
        }
      }
      health_activities: {
        Row: {
          id: string
          user_id: string
          data: string
          tipo: string | null
          km: number | null
          tempo: number | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          data?: string
          tipo?: string | null
          km?: number | null
          tempo?: number | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          data?: string
          tipo?: string | null
          km?: number | null
          tempo?: number | null
          created_at?: string
        }
      }
      library: {
        Row: {
          id: string
          user_id: string
          titulo: string
          autor: string | null
          capa_url: string | null
          status: 'fila_espera' | 'lendo' | 'finalizado' | 'desejos' | 'abandonado' | null
          total_pages: number | null
          current_page: number | null
          start_date: string | null
          end_date: string | null
          categories: string[] | null
          notes: Json | null
          avaliacao: number | null
          aprendizados: string | null
          formato: 'fisico' | 'kindle' | 'audiobook' | 'pdf' | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          titulo: string
          autor?: string | null
          capa_url?: string | null
          status?: 'fila_espera' | 'lendo' | 'finalizado' | 'desejos' | 'abandonado' | null
          total_pages?: number | null
          current_page?: number | null
          start_date?: string | null
          end_date?: string | null
          categories?: string[] | null
          notes?: Json | null
          avaliacao?: number | null
          aprendizados?: string | null
          formato?: 'fisico' | 'kindle' | 'audiobook' | 'pdf' | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          titulo?: string
          autor?: string | null
          capa_url?: string | null
          status?: 'fila_espera' | 'lendo' | 'finalizado' | 'desejos' | 'abandonado' | null
          total_pages?: number | null
          current_page?: number | null
          start_date?: string | null
          end_date?: string | null
          categories?: string[] | null
          notes?: Json | null
          avaliacao?: number | null
          aprendizados?: string | null
          formato?: 'fisico' | 'kindle' | 'audiobook' | 'pdf' | null
          created_at?: string
        }
      }
      reading_sessions: {
        Row: {
          id: string
          book_id: string
          user_id: string
          data: string
          paginas_lidas: number
          pagina_inicial: number | null
          pagina_final: number | null
          duracao_minutos: number | null
          notas: string | null
          created_at: string
        }
        Insert: {
          id?: string
          book_id: string
          user_id: string
          data?: string
          paginas_lidas: number
          pagina_inicial?: number | null
          pagina_final?: number | null
          duracao_minutos?: number | null
          notas?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          book_id?: string
          user_id?: string
          data?: string
          paginas_lidas?: number
          pagina_inicial?: number | null
          pagina_final?: number | null
          duracao_minutos?: number | null
          notas?: string | null
          created_at?: string
        }
      }
      reading_quotes: {
        Row: {
          id: string
          book_id: string
          user_id: string
          texto: string
          pagina: number | null
          capitulo: string | null
          favorito: boolean
          created_at: string
        }
        Insert: {
          id?: string
          book_id: string
          user_id: string
          texto: string
          pagina?: number | null
          capitulo?: string | null
          favorito?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          book_id?: string
          user_id?: string
          texto?: string
          pagina?: number | null
          capitulo?: string | null
          favorito?: boolean
          created_at?: string
        }
      }
      financial_fixed_expenses: {
        Row: {
          id: string
          user_id: string
          nome: string
          categoria: string
          valor: number
          frequencia: 'mensal' | 'semanal' | 'anual'
          dia_vencimento: number
          ativo: boolean
          observacoes: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          nome: string
          categoria: string
          valor: number
          frequencia?: 'mensal' | 'semanal' | 'anual'
          dia_vencimento: number
          ativo?: boolean
          observacoes?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          nome?: string
          categoria?: string
          valor?: number
          frequencia?: 'mensal' | 'semanal' | 'anual'
          dia_vencimento?: number
          ativo?: boolean
          observacoes?: string | null
          created_at?: string
        }
      }
      financial_transactions: {
        Row: {
          id: string
          user_id: string
          descricao: string
          valor: number
          tipo: 'receita' | 'despesa'
          categoria: string
          data: string
          status: 'pago' | 'pendente' | 'agendado'
          metodo_pagamento: 'pix' | 'cartao_credito' | 'cartao_debito' | 'dinheiro' | 'boleto' | 'outro' | null
          fixed_expense_id: string | null
          vehicle_log_id: string | null
          observacoes: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          descricao: string
          valor: number
          tipo: 'receita' | 'despesa'
          categoria: string
          data?: string
          status?: 'pago' | 'pendente' | 'agendado'
          metodo_pagamento?: 'pix' | 'cartao_credito' | 'cartao_debito' | 'dinheiro' | 'boleto' | 'outro' | null
          fixed_expense_id?: string | null
          vehicle_log_id?: string | null
          observacoes?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          descricao?: string
          valor?: number
          tipo?: 'receita' | 'despesa'
          categoria?: string
          data?: string
          status?: 'pago' | 'pendente' | 'agendado'
          metodo_pagamento?: 'pix' | 'cartao_credito' | 'cartao_debito' | 'dinheiro' | 'boleto' | 'outro' | null
          fixed_expense_id?: string | null
          vehicle_log_id?: string | null
          observacoes?: string | null
          created_at?: string
        }
      }
      gym_workout_plans: {
        Row: {
          id: string
          user_id: string
          nome: string
          descricao: string | null
          dia_semana: string | null
          ativo: boolean
          ordem: number
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          nome: string
          descricao?: string | null
          dia_semana?: string | null
          ativo?: boolean
          ordem?: number
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          nome?: string
          descricao?: string | null
          dia_semana?: string | null
          ativo?: boolean
          ordem?: number
          created_at?: string
        }
      }
      gym_exercises: {
        Row: {
          id: string
          workout_plan_id: string
          user_id: string
          nome: string
          grupo_muscular: string
          series: number
          repeticoes: string | null
          carga_padrao: number
          descanso_segundos: number
          observacoes: string | null
          ordem: number
          created_at: string
        }
        Insert: {
          id?: string
          workout_plan_id: string
          user_id: string
          nome: string
          grupo_muscular: string
          series?: number
          repeticoes?: string | null
          carga_padrao?: number
          descanso_segundos?: number
          observacoes?: string | null
          ordem?: number
          created_at?: string
        }
        Update: {
          id?: string
          workout_plan_id?: string
          user_id?: string
          nome?: string
          grupo_muscular?: string
          series?: number
          repeticoes?: string | null
          carga_padrao?: number
          descanso_segundos?: number
          observacoes?: string | null
          ordem?: number
          created_at?: string
        }
      }
      gym_workout_sessions: {
        Row: {
          id: string
          user_id: string
          workout_plan_id: string | null
          workout_name: string
          data: string
          duracao_minutos: number | null
          observacoes: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          workout_plan_id?: string | null
          workout_name: string
          data?: string
          duracao_minutos?: number | null
          observacoes?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          workout_plan_id?: string | null
          workout_name?: string
          data?: string
          duracao_minutos?: number | null
          observacoes?: string | null
          created_at?: string
        }
      }
      gym_workout_logs: {
        Row: {
          id: string
          session_id: string
          exercise_id: string | null
          user_id: string
          exercise_name: string
          serie_numero: number
          repeticoes: number
          carga_kg: number
          rpe: number | null
          created_at: string
        }
        Insert: {
          id?: string
          session_id: string
          exercise_id?: string | null
          user_id: string
          exercise_name: string
          serie_numero: number
          repeticoes: number
          carga_kg: number
          rpe?: number | null
          created_at?: string
        }
        Update: {
          id?: string
          session_id?: string
          exercise_id?: string | null
          user_id?: string
          exercise_name?: string
          serie_numero?: number
          repeticoes?: number
          carga_kg?: number
          rpe?: number | null
          created_at?: string
        }
      }
      gym_body_measurements: {
        Row: {
          id: string
          user_id: string
          data: string
          peso: number
          gordura_percentual: number | null
          braco_direito: number | null
          braco_esquerdo: number | null
          peitoral: number | null
          cintura: number | null
          coxa_direita: number | null
          coxa_esquerda: number | null
          observacoes: string | null
          foto_url: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          data?: string
          peso: number
          gordura_percentual?: number | null
          braco_direito?: number | null
          braco_esquerdo?: number | null
          peitoral?: number | null
          cintura?: number | null
          coxa_direita?: number | null
          coxa_esquerda?: number | null
          observacoes?: string | null
          foto_url?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          data?: string
          peso?: number
          gordura_percentual?: number | null
          braco_direito?: number | null
          braco_esquerdo?: number | null
          peitoral?: number | null
          cintura?: number | null
          coxa_direita?: number | null
          coxa_esquerda?: number | null
          observacoes?: string | null
          foto_url?: string | null
          created_at?: string
        }
      }
      user_notifications_settings: {
        Row: {
          id: string
          user_id: string
          notificacoes_ativas: boolean
          hora_creatina: string | null
          hora_whey: string | null
          hora_treino: string | null
          hora_leitura: string | null
          aviso_contas: boolean
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          notificacoes_ativas?: boolean
          hora_creatina?: string | null
          hora_whey?: string | null
          hora_treino?: string | null
          hora_leitura?: string | null
          aviso_contas?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          notificacoes_ativas?: boolean
          hora_creatina?: string | null
          hora_whey?: string | null
          hora_treino?: string | null
          hora_leitura?: string | null
          aviso_contas?: boolean
          created_at?: string
        }
      }
      financial_goals: {
        Row: {
          id: string
          user_id: string
          titulo: string
          descricao: string | null
          valor_alvo: number
          valor_atual: number
          data_alvo: string | null
          cor: string | null
          icone: string | null
          status: 'em_progresso' | 'concluido' | 'pausado'
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          titulo: string
          descricao?: string | null
          valor_alvo: number
          valor_atual?: number
          data_alvo?: string | null
          cor?: string | null
          icone?: string | null
          status?: 'em_progresso' | 'concluido' | 'pausado'
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          titulo?: string
          descricao?: string | null
          valor_alvo?: number
          valor_atual?: number
          data_alvo?: string | null
          cor?: string | null
          icone?: string | null
          status?: 'em_progresso' | 'concluido' | 'pausado'
          created_at?: string
        }
      }
      financial_goal_transactions: {
        Row: {
          id: string
          goal_id: string
          user_id: string
          tipo: 'deposito' | 'resgate'
          valor: number
          data: string
          observacoes: string | null
          created_at: string
        }
        Insert: {
          id?: string
          goal_id: string
          user_id: string
          tipo: 'deposito' | 'resgate'
          valor: number
          data?: string
          observacoes?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          goal_id?: string
          user_id?: string
          tipo?: 'deposito' | 'resgate'
          valor?: number
          data?: string
          observacoes?: string | null
          created_at?: string
        }
      }
    }
  }
}
