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
          name: string
          birthday: string
          flower_name: string
          flower_meaning: string
          theme_color: string
          flower_asset: string
          created_at: string
        }
        Insert: {
          id: string
          name: string
          birthday: string
          flower_name: string
          flower_meaning: string
          theme_color: string
          flower_asset: string
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          birthday?: string
          flower_name?: string
          flower_meaning?: string
          theme_color?: string
          flower_asset?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'profiles_id_fkey'
            columns: ['id']
            isOneToOne: true
            referencedRelation: 'users'
            referencedColumns: ['id']
          },
        ]
      }
      letters: {
        Row: {
          id: string
          sender_id: string
          receiver_id: string
          content: string
          photo_path: string | null
          youtube_id: string | null
          is_sealed: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          sender_id: string
          receiver_id: string
          content?: string
          photo_path?: string | null
          youtube_id?: string | null
          is_sealed?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          sender_id?: string
          receiver_id?: string
          content?: string
          photo_path?: string | null
          youtube_id?: string | null
          is_sealed?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'letters_sender_id_fkey'
            columns: ['sender_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'letters_receiver_id_fkey'
            columns: ['receiver_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      letter_reads: {
        Row: {
          letter_id: string
          receiver_id: string
          opened_at: string
        }
        Insert: {
          letter_id: string
          receiver_id: string
          opened_at?: string
        }
        Update: {
          letter_id?: string
          receiver_id?: string
          opened_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'letter_reads_letter_id_fkey'
            columns: ['letter_id']
            isOneToOne: true
            referencedRelation: 'letters'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'letter_reads_receiver_id_fkey'
            columns: ['receiver_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      event_settings: {
        Row: {
          id: number
          event_name: string
          open_at: string
          intro_message: string
          is_maintenance: boolean
        }
        Insert: {
          id?: number
          event_name: string
          open_at: string
          intro_message: string
          is_maintenance?: boolean
        }
        Update: {
          id?: number
          event_name?: string
          open_at?: string
          intro_message?: string
          is_maintenance?: boolean
        }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      get_event_open_at: {
        Args: Record<string, never>
        Returns: string
      }
      is_event_open: {
        Args: Record<string, never>
        Returns: boolean
      }
      has_entry_grant: {
        Args: Record<string, never>
        Returns: boolean
      }
      is_registered_user: {
        Args: Record<string, never>
        Returns: boolean
      }
      can_read_letter: {
        Args: { target_letter_id: string }
        Returns: boolean
      }
      can_manage_letter_photo: {
        Args: { object_name: string }
        Returns: boolean
      }
      can_read_letter_photo: {
        Args: { object_name: string }
        Returns: boolean
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
