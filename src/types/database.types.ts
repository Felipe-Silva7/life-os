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
      health_habits: {
        Row: {
          id: string
          user_id: string
          data: string
          creatina: boolean | null
          treino: boolean | null
          pedal: boolean | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          data?: string
          creatina?: boolean | null
          treino?: boolean | null
          pedal?: boolean | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          data?: string
          creatina?: boolean | null
          treino?: boolean | null
          pedal?: boolean | null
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
          status: 'fila_espera' | 'lendo' | 'finalizado' | null
          progresso_percentual: number | null
          avaliacao: number | null
          aprendizados: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          titulo: string
          autor?: string | null
          capa_url?: string | null
          status?: 'fila_espera' | 'lendo' | 'finalizado' | null
          progresso_percentual?: number | null
          avaliacao?: number | null
          aprendizados?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          titulo?: string
          autor?: string | null
          capa_url?: string | null
          status?: 'fila_espera' | 'lendo' | 'finalizado' | null
          progresso_percentual?: number | null
          avaliacao?: number | null
          aprendizados?: string | null
          created_at?: string
        }
      }
    }
  }
}
