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
          receiver_id: string | null
          receiver_slot_id: string | null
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
          receiver_id?: string | null
          receiver_slot_id?: string | null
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
          receiver_id?: string | null
          receiver_slot_id?: string | null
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
      participant_slots: {
        Row: {
          id: string
          name: string
          birthday: string
          flower_name: string
          flower_meaning: string
          theme_color: string
          flower_asset: string
          claimed_by: string | null
          claimed_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          birthday: string
          flower_name: string
          flower_meaning: string
          theme_color: string
          flower_asset: string
          claimed_by?: string | null
          claimed_at?: string | null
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
          claimed_by?: string | null
          claimed_at?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'participant_slots_claimed_by_fkey'
            columns: ['claimed_by']
            isOneToOne: false
            referencedRelation: 'users'
            referencedColumns: ['id']
          },
        ]
      }
      participant_invites: {
        Row: {
          slot_id: string
          code_hash: string
          created_at: string
        }
        Insert: {
          slot_id: string
          code_hash: string
          created_at?: string
        }
        Update: {
          slot_id?: string
          code_hash?: string
          created_at?: string
        }
        Relationships: []
      }
      participant_registration_attempts: {
        Row: {
          id: string
          auth_uid: string
          attempted_at: string
          is_success: boolean
        }
        Insert: {
          id?: string
          auth_uid: string
          attempted_at?: string
          is_success?: boolean
        }
        Update: {
          id?: string
          auth_uid?: string
          attempted_at?: string
          is_success?: boolean
        }
        Relationships: []
      }
      entry_grants: {
        Row: {
          id: string
          grant_token_hash: string
          selected_profile_id: string | null
          auth_uid: string | null
          auth_session_id: string | null
          expires_at: string
          selected_at: string | null
          bound_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          grant_token_hash: string
          selected_profile_id?: string | null
          auth_uid?: string | null
          auth_session_id?: string | null
          expires_at: string
          selected_at?: string | null
          bound_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          grant_token_hash?: string
          selected_profile_id?: string | null
          auth_uid?: string | null
          auth_session_id?: string | null
          expires_at?: string
          selected_at?: string | null
          bound_at?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'entry_grants_selected_profile_id_fkey'
            columns: ['selected_profile_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'entry_grants_auth_uid_fkey'
            columns: ['auth_uid']
            isOneToOne: false
            referencedRelation: 'users'
            referencedColumns: ['id']
          },
        ]
      }
      entry_attempts: {
        Row: {
          id: string
          ip_hash: string
          attempted_at: string
        }
        Insert: {
          id?: string
          ip_hash: string
          attempted_at?: string
        }
        Update: {
          id?: string
          ip_hash?: string
          attempted_at?: string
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
      get_registration_status: {
        Args: Record<string, never>
        Returns: Array<{
          slot_id: string
          name: string
          claimed: boolean
        }>
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
