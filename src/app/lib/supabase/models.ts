export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.17"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      activity_logs: {
        Row: {
          action: string
          activity_id: string
          created_at: string
          description: string | null
          entity_id: string | null
          entity_type: string
          metadata: NonNullable<Json>
          project_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          activity_id?: string
          created_at?: string
          description?: string | null
          entity_id?: string | null
          entity_type: string
          metadata?: NonNullable<Json>
          project_id?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          activity_id?: string
          created_at?: string
          description?: string | null
          entity_id?: string | null
          entity_type?: string
          metadata?: NonNullable<Json>
          project_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "activity_logs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "activity_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      attendance_records: {
        Row: {
          absence_reason: string | null
          attendance_date: string
          attendance_id: string
          check_in: string | null
          check_out: string | null
          created_at: string
          notes: string | null
          profile_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          absence_reason?: string | null
          attendance_date?: string
          attendance_id?: string
          check_in?: string | null
          check_out?: string | null
          created_at?: string
          notes?: string | null
          profile_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          absence_reason?: string | null
          attendance_date?: string
          attendance_id?: string
          check_in?: string | null
          check_out?: string | null
          created_at?: string
          notes?: string | null
          profile_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_records_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      calendar_event_participants: {
        Row: {
          client_id: string | null
          created_at: string
          event_id: string
          event_participant_id: string
          profile_id: string | null
          supplier_id: string | null
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          created_at?: string
          event_id: string
          event_participant_id?: string
          profile_id?: string | null
          supplier_id?: string | null
        }
        Update: {
          client_id?: string | null
          created_at?: string
          event_id?: string
          event_participant_id?: string
          profile_id?: string | null
          supplier_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "calendar_event_participants_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "calendar_event_participants_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "calendar_events"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "calendar_event_participants_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "calendar_event_participants_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["supplier_id"]
          },
        ]
      }
      calendar_events: {
        Row: {
          all_day: boolean
          cancellation_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          client_id: string | null
          created_at: string
          created_by: string
          description: string | null
          end_at: string | null
          event_id: string
          event_type: string
          lead_id: string | null
          location: string | null
          project_id: string | null
          source_id: string | null
          source_type: string | null
          start_at: string
          status: string
          task_id: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          all_day?: boolean
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          client_id?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          end_at?: string | null
          event_id?: string
          event_type: string
          lead_id?: string | null
          location?: string | null
          project_id?: string | null
          source_id?: string | null
          source_type?: string | null
          start_at: string
          status?: string
          task_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          all_day?: boolean
          cancellation_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          end_at?: string | null
          event_id?: string
          event_type?: string
          lead_id?: string | null
          location?: string | null
          project_id?: string | null
          source_id?: string | null
          source_type?: string | null
          start_at?: string
          status?: string
          task_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendar_events_cancelled_by_fkey"
            columns: ["cancelled_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "calendar_events_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "calendar_events_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "calendar_events_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["lead_id"]
          },
          {
            foreignKeyName: "calendar_events_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "calendar_events_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["task_id"]
          },
        ]
      }
      clients: {
        Row: {
          address_line_1: string | null
          city: string | null
          client_id: string
          client_type: string
          contact_person: string | null
          country: string | null
          created_at: string | null
          created_by: string | null
          deleted_at: string | null
          email: string | null
          first_name: string | null
          last_contacted_at: string | null
          last_name: string | null
          logo_url: string | null
          name: string | null
          neighborhood: string | null
          nif: string | null
          notes: string | null
          organization_name: string | null
          phone: string | null
          preferred_contact_method: string | null
          province: string | null
          status: string
          updated_at: string | null
          updated_by: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address_line_1?: string | null
          city?: string | null
          client_id?: string
          client_type: string
          contact_person?: string | null
          country?: string | null
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          email?: string | null
          first_name?: string | null
          last_contacted_at?: string | null
          last_name?: string | null
          logo_url?: string | null
          name?: string | null
          neighborhood?: string | null
          nif?: string | null
          notes?: string | null
          organization_name?: string | null
          phone?: string | null
          preferred_contact_method?: string | null
          province?: string | null
          status?: string
          updated_at?: string | null
          updated_by?: string | null
          website?: string | null
        }
        Update: {
          address_line_1?: string | null
          city?: string | null
          client_id?: string
          client_type?: string
          contact_person?: string | null
          country?: string | null
          created_at?: string | null
          created_by?: string | null
          deleted_at?: string | null
          email?: string | null
          first_name?: string | null
          last_contacted_at?: string | null
          last_name?: string | null
          logo_url?: string | null
          name?: string | null
          neighborhood?: string | null
          nif?: string | null
          notes?: string | null
          organization_name?: string | null
          phone?: string | null
          preferred_contact_method?: string | null
          province?: string | null
          status?: string
          updated_at?: string | null
          updated_by?: string | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clients_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "clients_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      contact_requests: {
        Row: {
          assigned_to: string | null
          created_at: string
          email: string | null
          id: string
          image_path: string | null
          lead_id: string | null
          message: string | null
          name: string
          phone: string
          service: string
          source: string
          status: string
          updated_at: string
          urgency: string | null
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          created_at?: string
          email?: string | null
          id?: string
          image_path?: string | null
          lead_id?: string | null
          message?: string | null
          name: string
          phone: string
          service: string
          source?: string
          status?: string
          updated_at?: string
          urgency?: string | null
        }
        Update: {
          assigned_to?: string | null
          created_at?: string
          email?: string | null
          id?: string
          image_path?: string | null
          lead_id?: string | null
          message?: string | null
          name?: string
          phone?: string
          service?: string
          source?: string
          status?: string
          updated_at?: string
          urgency?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contact_requests_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["lead_id"]
          },
        ]
      }
      contact_submissions: {
        Row: {
          created_at: string
          email: string | null
          id: string
          image_path: string | null
          message: string | null
          name: string
          phone: string
          service: string
          status: string
          updated_at: string
          urgency: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          image_path?: string | null
          message?: string | null
          name: string
          phone: string
          service: string
          status?: string
          updated_at?: string
          urgency?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          image_path?: string | null
          message?: string | null
          name?: string
          phone?: string
          service?: string
          status?: string
          updated_at?: string
          urgency?: string | null
        }
        Relationships: []
      }
      conversation_participants: {
        Row: {
          conversation_id: string
          joined_at: string | null
          profile_id: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          joined_at?: string | null
          profile_id: string
        }
        Update: {
          conversation_id?: string
          joined_at?: string | null
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_participants_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_participants_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      conversation_reads: {
        Row: {
          conversation_id: string
          last_read_at: string
          profile_id: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          last_read_at?: string
          profile_id: string
        }
        Update: {
          conversation_id?: string
          last_read_at?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_reads_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_reads_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      conversations: {
        Row: {
          conversation_type: string
          created_at: string | null
          id: string
          is_group: boolean | null
          project_id: string | null
        }
        ComputedFields: never
        Insert: {
          conversation_type?: string
          created_at?: string | null
          id?: string
          is_group?: boolean | null
          project_id?: string | null
        }
        Update: {
          conversation_type?: string
          created_at?: string | null
          id?: string
          is_group?: boolean | null
          project_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conversations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["project_id"]
          },
        ]
      }
      deliverables: {
        Row: {
          completed_at: string | null
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          phase_id: string
          progress: number
          sort_order: number
          stage_id: string | null
          start_date: string | null
          status: string
          title: string
          updated_at: string
          weight: number
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          phase_id: string
          progress?: number
          sort_order?: number
          stage_id?: string | null
          start_date?: string | null
          status?: string
          title: string
          updated_at?: string
          weight?: number
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          phase_id?: string
          progress?: number
          sort_order?: number
          stage_id?: string | null
          start_date?: string | null
          status?: string
          title?: string
          updated_at?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "deliverables_phase_id_fkey"
            columns: ["phase_id"]
            isOneToOne: false
            referencedRelation: "project_phases"
            referencedColumns: ["phase_id"]
          },
          {
            foreignKeyName: "deliverables_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "phase_stages"
            referencedColumns: ["stage_id"]
          },
        ]
      }
      document_versions: {
        Row: {
          created_at: string
          document_id: string
          file_path: string
          uploaded_by: string | null
          version_id: string
          version_number: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          document_id: string
          file_path: string
          uploaded_by?: string | null
          version_id?: string
          version_number: number
        }
        Update: {
          created_at?: string
          document_id?: string
          file_path?: string
          uploaded_by?: string | null
          version_id?: string
          version_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "document_versions_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["document_id"]
          },
          {
            foreignKeyName: "document_versions_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      documents: {
        Row: {
          created_at: string | null
          document_id: string
          file_path: string
          folder_id: string
          name: string
          project_id: string
          updated_at: string | null
          uploaded_by: string | null
          version: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          document_id?: string
          file_path: string
          folder_id: string
          name: string
          project_id: string
          updated_at?: string | null
          uploaded_by?: string | null
          version?: number | null
        }
        Update: {
          created_at?: string | null
          document_id?: string
          file_path?: string
          folder_id?: string
          name?: string
          project_id?: string
          updated_at?: string | null
          uploaded_by?: string | null
          version?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "documents_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "folders"
            referencedColumns: ["folder_id"]
          },
          {
            foreignKeyName: "documents_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "documents_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      folders: {
        Row: {
          created_at: string | null
          folder_id: string
          is_system: boolean | null
          name: string
          parent_id: string | null
          project_id: string
          slug: string | null
          sort_order: number | null
          type: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          folder_id?: string
          is_system?: boolean | null
          name: string
          parent_id?: string | null
          project_id: string
          slug?: string | null
          sort_order?: number | null
          type?: string | null
        }
        Update: {
          created_at?: string | null
          folder_id?: string
          is_system?: boolean | null
          name?: string
          parent_id?: string | null
          project_id?: string
          slug?: string | null
          sort_order?: number | null
          type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "folders_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "folders"
            referencedColumns: ["folder_id"]
          },
          {
            foreignKeyName: "folders_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["project_id"]
          },
        ]
      }
      lead_notes: {
        Row: {
          content: string
          created_at: string
          created_by: string | null
          lead_id: string
          note_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          created_by?: string | null
          lead_id: string
          note_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          content?: string
          created_at?: string
          created_by?: string | null
          lead_id?: string
          note_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lead_notes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "lead_notes_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["lead_id"]
          },
          {
            foreignKeyName: "lead_notes_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      lead_reminders: {
        Row: {
          assigned_to: string | null
          completed_at: string | null
          created_at: string
          created_by: string | null
          description: string | null
          due_at: string
          event_id: string | null
          lead_id: string
          reminder_id: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_at: string
          event_id?: string | null
          lead_id: string
          reminder_id?: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_at?: string
          event_id?: string | null
          lead_id?: string
          reminder_id?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_reminders_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "lead_reminders_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "lead_reminders_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "calendar_events"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "lead_reminders_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["lead_id"]
          },
        ]
      }
      lead_stage_history: {
        Row: {
          changed_by: string | null
          created_at: string
          history_id: string
          lead_id: string
          new_status: string
          notes: string | null
          previous_status: string | null
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          created_at?: string
          history_id?: string
          lead_id: string
          new_status: string
          notes?: string | null
          previous_status?: string | null
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          history_id?: string
          lead_id?: string
          new_status?: string
          notes?: string | null
          previous_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lead_stage_history_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "lead_stage_history_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["lead_id"]
          },
        ]
      }
      leads: {
        Row: {
          budget: number | null
          company: string | null
          created_at: string
          created_by: string | null
          description: string | null
          email: string | null
          image_path: string | null
          lead_id: string
          location: string | null
          name: string
          notes: string | null
          phone: string | null
          project_name: string
          project_type: string
          source: string
          status: string
          updated_at: string
          urgency: string | null
        }
        ComputedFields: never
        Insert: {
          budget?: number | null
          company?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          email?: string | null
          image_path?: string | null
          lead_id?: string
          location?: string | null
          name: string
          notes?: string | null
          phone?: string | null
          project_name: string
          project_type: string
          source?: string
          status?: string
          updated_at?: string
          urgency?: string | null
        }
        Update: {
          budget?: number | null
          company?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          email?: string | null
          image_path?: string | null
          lead_id?: string
          location?: string | null
          name?: string
          notes?: string | null
          phone?: string | null
          project_name?: string
          project_type?: string
          source?: string
          status?: string
          updated_at?: string
          urgency?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leads_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      message_attachments: {
        Row: {
          conversation_id: string
          created_at: string
          file_name: string
          file_size: number
          id: string
          message_id: string
          mime_type: string
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          created_at?: string
          file_name: string
          file_size: number
          id?: string
          message_id: string
          mime_type: string
          storage_path: string
        }
        Update: {
          conversation_id?: string
          created_at?: string
          file_name?: string
          file_size?: number
          id?: string
          message_id?: string
          mime_type?: string
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_attachments_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_attachments_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string | null
          conversation_id: string | null
          created_at: string | null
          delivered_at: string | null
          id: string
          read_at: string | null
          sender_id: string | null
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          conversation_id?: string | null
          created_at?: string | null
          delivered_at?: string | null
          id?: string
          read_at?: string | null
          sender_id?: string | null
        }
        Update: {
          content?: string | null
          conversation_id?: string | null
          created_at?: string | null
          delivered_at?: string | null
          id?: string
          read_at?: string | null
          sender_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      milestones: {
        Row: {
          completed_at: string | null
          created_at: string
          date: string
          description: string | null
          id: string
          phase_id: string | null
          project_id: string
          sort_order: number
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          date: string
          description?: string | null
          id?: string
          phase_id?: string | null
          project_id: string
          sort_order?: number
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          date?: string
          description?: string | null
          id?: string
          phase_id?: string | null
          project_id?: string
          sort_order?: number
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "milestones_phase_id_fkey"
            columns: ["phase_id"]
            isOneToOne: false
            referencedRelation: "project_phases"
            referencedColumns: ["phase_id"]
          },
          {
            foreignKeyName: "milestones_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["project_id"]
          },
        ]
      }
      notifications: {
        Row: {
          action_url: string | null
          created_at: string
          description: string
          expires_at: string | null
          is_read: boolean
          metadata: NonNullable<Json>
          notification_id: string
          project_id: string | null
          read_at: string | null
          recipient_id: string
          task_id: string | null
          title: string
          type: string
        }
        ComputedFields: never
        Insert: {
          action_url?: string | null
          created_at?: string
          description: string
          expires_at?: string | null
          is_read?: boolean
          metadata?: NonNullable<Json>
          notification_id?: string
          project_id?: string | null
          read_at?: string | null
          recipient_id: string
          task_id?: string | null
          title: string
          type: string
        }
        Update: {
          action_url?: string | null
          created_at?: string
          description?: string
          expires_at?: string | null
          is_read?: boolean
          metadata?: NonNullable<Json>
          notification_id?: string
          project_id?: string | null
          read_at?: string | null
          recipient_id?: string
          task_id?: string | null
          title?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "notifications_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "notifications_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["task_id"]
          },
        ]
      }
      organisation_notification_settings: {
        Row: {
          channel_email: boolean
          channel_in_app: boolean
          created_at: string
          id: number
          notify_approvals: boolean
          notify_attendance: boolean
          notify_deadlines: boolean
          notify_mentions: boolean
          notify_messages: boolean
          notify_project_updates: boolean
          notify_task_assignments: boolean
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          channel_email?: boolean
          channel_in_app?: boolean
          created_at?: string
          id?: number
          notify_approvals?: boolean
          notify_attendance?: boolean
          notify_deadlines?: boolean
          notify_mentions?: boolean
          notify_messages?: boolean
          notify_project_updates?: boolean
          notify_task_assignments?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          channel_email?: boolean
          channel_in_app?: boolean
          created_at?: string
          id?: number
          notify_approvals?: boolean
          notify_attendance?: boolean
          notify_deadlines?: boolean
          notify_mentions?: boolean
          notify_messages?: boolean
          notify_project_updates?: boolean
          notify_task_assignments?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organisation_notification_settings_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      partners: {
        Row: {
          address: string | null
          created_at: string | null
          email: string | null
          name: string
          partner_id: string
          phone: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string | null
          email?: string | null
          name: string
          partner_id?: string
          phone?: string | null
          status?: string
        }
        Update: {
          address?: string | null
          created_at?: string | null
          email?: string | null
          name?: string
          partner_id?: string
          phone?: string | null
          status?: string
        }
        Relationships: []
      }
      permission_audit_logs: {
        Row: {
          actor_profile_id: string | null
          audit_id: number
          created_at: string
          new_effect: string | null
          permission_key: string
          previous_effect: string | null
          reason: string | null
          target_profile_id: string | null
        }
        ComputedFields: never
        Insert: {
          actor_profile_id?: string | null
          audit_id?: never
          created_at?: string
          new_effect?: string | null
          permission_key: string
          previous_effect?: string | null
          reason?: string | null
          target_profile_id?: string | null
        }
        Update: {
          actor_profile_id?: string | null
          audit_id?: never
          created_at?: string
          new_effect?: string | null
          permission_key?: string
          previous_effect?: string | null
          reason?: string | null
          target_profile_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "permission_audit_logs_actor_profile_id_fkey"
            columns: ["actor_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "permission_audit_logs_target_profile_id_fkey"
            columns: ["target_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      permissions: {
        Row: {
          created_at: string
          description: string | null
          key: string
          module: string
          name: string
          permission_id: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          key: string
          module: string
          name: string
          permission_id?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          key?: string
          module?: string
          name?: string
          permission_id?: number
        }
        Relationships: []
      }
      phase_stages: {
        Row: {
          actual_end: string | null
          actual_start: string | null
          created_at: string
          description: string | null
          name: string
          phase_id: string
          planned_end: string | null
          planned_start: string | null
          progress: number | null
          sort_order: number
          stage_id: string
          status: string
          updated_at: string
          weight: number
        }
        ComputedFields: never
        Insert: {
          actual_end?: string | null
          actual_start?: string | null
          created_at?: string
          description?: string | null
          name: string
          phase_id: string
          planned_end?: string | null
          planned_start?: string | null
          progress?: number | null
          sort_order?: number
          stage_id?: string
          status?: string
          updated_at?: string
          weight?: number
        }
        Update: {
          actual_end?: string | null
          actual_start?: string | null
          created_at?: string
          description?: string | null
          name?: string
          phase_id?: string
          planned_end?: string | null
          planned_start?: string | null
          progress?: number | null
          sort_order?: number
          stage_id?: string
          status?: string
          updated_at?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "phase_stages_phase_id_fkey"
            columns: ["phase_id"]
            isOneToOne: false
            referencedRelation: "project_phases"
            referencedColumns: ["phase_id"]
          },
        ]
      }
      portfolio_categories: {
        Row: {
          created_at: string
          description: string | null
          display_order: number
          name: string
          portfolio_category_id: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number
          name: string
          portfolio_category_id?: string
          slug: string
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number
          name?: string
          portfolio_category_id?: string
          slug?: string
        }
        Relationships: []
      }
      portfolio_images: {
        Row: {
          alt_text: string
          caption: string | null
          created_at: string
          display_order: number
          image_type: string
          portfolio_image_id: string
          portfolio_project_id: string
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          alt_text: string
          caption?: string | null
          created_at?: string
          display_order?: number
          image_type?: string
          portfolio_image_id?: string
          portfolio_project_id: string
          storage_path: string
        }
        Update: {
          alt_text?: string
          caption?: string | null
          created_at?: string
          display_order?: number
          image_type?: string
          portfolio_image_id?: string
          portfolio_project_id?: string
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "portfolio_images_portfolio_project_id_fkey"
            columns: ["portfolio_project_id"]
            isOneToOne: false
            referencedRelation: "portfolio_projects"
            referencedColumns: ["portfolio_project_id"]
          },
        ]
      }
      portfolio_project_categories: {
        Row: {
          portfolio_category_id: string
          portfolio_project_id: string
        }
        ComputedFields: never
        Insert: {
          portfolio_category_id: string
          portfolio_project_id: string
        }
        Update: {
          portfolio_category_id?: string
          portfolio_project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "portfolio_project_categories_portfolio_category_id_fkey"
            columns: ["portfolio_category_id"]
            isOneToOne: false
            referencedRelation: "portfolio_categories"
            referencedColumns: ["portfolio_category_id"]
          },
          {
            foreignKeyName: "portfolio_project_categories_portfolio_project_id_fkey"
            columns: ["portfolio_project_id"]
            isOneToOne: false
            referencedRelation: "portfolio_projects"
            referencedColumns: ["portfolio_project_id"]
          },
        ]
      }
      portfolio_projects: {
        Row: {
          architectural_style: string | null
          area_sqm: number | null
          bathrooms: number | null
          bedrooms: number | null
          client_display_name: string | null
          completion_date: string | null
          country: string
          cover_image_alt: string | null
          cover_image_path: string | null
          created_at: string
          created_by: string | null
          description: string | null
          display_order: number
          floors: number | null
          gallery_image_paths: string[]
          is_featured: boolean
          location_name: string | null
          municipality: string | null
          portfolio_project_id: string
          project_code: string | null
          project_id: string | null
          project_type: string
          published_at: string | null
          seo_description: string | null
          seo_title: string | null
          services: string[]
          slug: string
          speciality: string | null
          start_date: string | null
          status: string
          summary: string
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          architectural_style?: string | null
          area_sqm?: number | null
          bathrooms?: number | null
          bedrooms?: number | null
          client_display_name?: string | null
          completion_date?: string | null
          country?: string
          cover_image_alt?: string | null
          cover_image_path?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          display_order?: number
          floors?: number | null
          gallery_image_paths?: string[]
          is_featured?: boolean
          location_name?: string | null
          municipality?: string | null
          portfolio_project_id?: string
          project_code?: string | null
          project_id?: string | null
          project_type?: string
          published_at?: string | null
          seo_description?: string | null
          seo_title?: string | null
          services?: string[]
          slug: string
          speciality?: string | null
          start_date?: string | null
          status?: string
          summary: string
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          architectural_style?: string | null
          area_sqm?: number | null
          bathrooms?: number | null
          bedrooms?: number | null
          client_display_name?: string | null
          completion_date?: string | null
          country?: string
          cover_image_alt?: string | null
          cover_image_path?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          display_order?: number
          floors?: number | null
          gallery_image_paths?: string[]
          is_featured?: boolean
          location_name?: string | null
          municipality?: string | null
          portfolio_project_id?: string
          project_code?: string | null
          project_id?: string | null
          project_type?: string
          published_at?: string | null
          seo_description?: string | null
          seo_title?: string | null
          services?: string[]
          slug?: string
          speciality?: string | null
          start_date?: string | null
          status?: string
          summary?: string
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "portfolio_projects_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "projects"
            referencedColumns: ["project_id"]
          },
        ]
      }
      profiles: {
        Row: {
          bio: string | null
          created_at: string | null
          department: string | null
          dob: string | null
          email: string | null
          first_name: string
          job_title: string | null
          last_name: string
          nationality: string | null
          phone_number: string | null
          profile_id: string
          profile_picture: string | null
          role_id: number | null
          status: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          bio?: string | null
          created_at?: string | null
          department?: string | null
          dob?: string | null
          email?: string | null
          first_name: string
          job_title?: string | null
          last_name: string
          nationality?: string | null
          phone_number?: string | null
          profile_id: string
          profile_picture?: string | null
          role_id?: number | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          bio?: string | null
          created_at?: string | null
          department?: string | null
          dob?: string | null
          email?: string | null
          first_name?: string
          job_title?: string | null
          last_name?: string
          nationality?: string | null
          phone_number?: string | null
          profile_id?: string
          profile_picture?: string | null
          role_id?: number | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["role_id"]
          },
        ]
      }
      project_brief_attachments: {
        Row: {
          brief_id: string
          category: string
          created_at: string
          file_size: number
          id: string
          mime_type: string
          original_name: string
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          brief_id: string
          category?: string
          created_at?: string
          file_size: number
          id?: string
          mime_type: string
          original_name: string
          storage_path: string
        }
        Update: {
          brief_id?: string
          category?: string
          created_at?: string
          file_size?: number
          id?: string
          mime_type?: string
          original_name?: string
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_brief_attachments_brief_id_fkey"
            columns: ["brief_id"]
            isOneToOne: false
            referencedRelation: "project_briefs"
            referencedColumns: ["id"]
          },
        ]
      }
      project_briefs: {
        Row: {
          architectural_style: string[]
          architectural_style_other: string | null
          attachments: NonNullable<Json>
          bedrooms_count: number | null
          budget: number | null
          budget_undisclosed: boolean
          cars_count: number | null
          colour_material_preferences: string | null
          construction_start: string | null
          contact_email: string
          contact_phone: string
          converted_project_id: string | null
          created_at: string
          current_home_dislikes: string | null
          current_home_likes: string | null
          decision_makers: string | null
          desired_spaces: string[]
          desired_spaces_other: string | null
          domestic_workers: string | null
          domestic_workers_count: number | null
          essential_space: string | null
          existing_buildings: string | null
          family_growth: string | null
          floor_count: string | null
          floor_count_other: string | null
          full_name: string
          has_trees: string | null
          id: string
          infrastructure: string[]
          internal_notes: string | null
          kitchen_layout: string | null
          land_area: number | null
          land_length: number | null
          land_ownership: string | null
          land_type: string | null
          land_width: number | null
          latitude: number | null
          location_address: string | null
          location_city: string | null
          location_municipality: string | null
          location_neighborhood: string | null
          location_province: string | null
          location_reference: string | null
          longitude: number | null
          map_link: string | null
          natural_light_rating: number | null
          other_information: string | null
          pets: string | null
          preferred_contact: string | null
          privacy_rating: number | null
          project_priorities: string[]
          reference_links: string | null
          rejection_reason: string | null
          resident_profiles: string | null
          residents_count: number | null
          reviewed_at: string | null
          reviewed_by: string | null
          service_scope: string
          status: string
          suites_count: number | null
          updated_at: string
          visitors_frequency: string | null
          works_from_home: string | null
        }
        ComputedFields: never
        Insert: {
          architectural_style?: string[]
          architectural_style_other?: string | null
          attachments?: NonNullable<Json>
          bedrooms_count?: number | null
          budget?: number | null
          budget_undisclosed?: boolean
          cars_count?: number | null
          colour_material_preferences?: string | null
          construction_start?: string | null
          contact_email: string
          contact_phone: string
          converted_project_id?: string | null
          created_at?: string
          current_home_dislikes?: string | null
          current_home_likes?: string | null
          decision_makers?: string | null
          desired_spaces?: string[]
          desired_spaces_other?: string | null
          domestic_workers?: string | null
          domestic_workers_count?: number | null
          essential_space?: string | null
          existing_buildings?: string | null
          family_growth?: string | null
          floor_count?: string | null
          floor_count_other?: string | null
          full_name: string
          has_trees?: string | null
          id?: string
          infrastructure?: string[]
          internal_notes?: string | null
          kitchen_layout?: string | null
          land_area?: number | null
          land_length?: number | null
          land_ownership?: string | null
          land_type?: string | null
          land_width?: number | null
          latitude?: number | null
          location_address?: string | null
          location_city?: string | null
          location_municipality?: string | null
          location_neighborhood?: string | null
          location_province?: string | null
          location_reference?: string | null
          longitude?: number | null
          map_link?: string | null
          natural_light_rating?: number | null
          other_information?: string | null
          pets?: string | null
          preferred_contact?: string | null
          privacy_rating?: number | null
          project_priorities?: string[]
          reference_links?: string | null
          rejection_reason?: string | null
          resident_profiles?: string | null
          residents_count?: number | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          service_scope?: string
          status?: string
          suites_count?: number | null
          updated_at?: string
          visitors_frequency?: string | null
          works_from_home?: string | null
        }
        Update: {
          architectural_style?: string[]
          architectural_style_other?: string | null
          attachments?: NonNullable<Json>
          bedrooms_count?: number | null
          budget?: number | null
          budget_undisclosed?: boolean
          cars_count?: number | null
          colour_material_preferences?: string | null
          construction_start?: string | null
          contact_email?: string
          contact_phone?: string
          converted_project_id?: string | null
          created_at?: string
          current_home_dislikes?: string | null
          current_home_likes?: string | null
          decision_makers?: string | null
          desired_spaces?: string[]
          desired_spaces_other?: string | null
          domestic_workers?: string | null
          domestic_workers_count?: number | null
          essential_space?: string | null
          existing_buildings?: string | null
          family_growth?: string | null
          floor_count?: string | null
          floor_count_other?: string | null
          full_name?: string
          has_trees?: string | null
          id?: string
          infrastructure?: string[]
          internal_notes?: string | null
          kitchen_layout?: string | null
          land_area?: number | null
          land_length?: number | null
          land_ownership?: string | null
          land_type?: string | null
          land_width?: number | null
          latitude?: number | null
          location_address?: string | null
          location_city?: string | null
          location_municipality?: string | null
          location_neighborhood?: string | null
          location_province?: string | null
          location_reference?: string | null
          longitude?: number | null
          map_link?: string | null
          natural_light_rating?: number | null
          other_information?: string | null
          pets?: string | null
          preferred_contact?: string | null
          privacy_rating?: number | null
          project_priorities?: string[]
          reference_links?: string | null
          rejection_reason?: string | null
          resident_profiles?: string | null
          residents_count?: number | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          service_scope?: string
          status?: string
          suites_count?: number | null
          updated_at?: string
          visitors_frequency?: string | null
          works_from_home?: string | null
        }
        Relationships: []
      }
      project_change_orders: {
        Row: {
          approved_by: string | null
          created_at: string
          currency: string
          decision_at: string | null
          description: string | null
          id: string
          project_id: string
          requested_at: string
          requested_by: string | null
          status: string
          title: string
          updated_at: string
          value: number
        }
        ComputedFields: never
        Insert: {
          approved_by?: string | null
          created_at?: string
          currency?: string
          decision_at?: string | null
          description?: string | null
          id?: string
          project_id: string
          requested_at?: string
          requested_by?: string | null
          status?: string
          title: string
          updated_at?: string
          value?: number
        }
        Update: {
          approved_by?: string | null
          created_at?: string
          currency?: string
          decision_at?: string | null
          description?: string | null
          id?: string
          project_id?: string
          requested_at?: string
          requested_by?: string | null
          status?: string
          title?: string
          updated_at?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "project_change_orders_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["project_id"]
          },
        ]
      }
      project_code_counters: {
        Row: {
          last_number: number
          speciality_code: string
          year: number
        }
        ComputedFields: never
        Insert: {
          last_number?: number
          speciality_code: string
          year: number
        }
        Update: {
          last_number?: number
          speciality_code?: string
          year?: number
        }
        Relationships: []
      }
      project_documents: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          file_size: number | null
          id: string
          mime_type: string | null
          name: string
          project_id: string
          revision: string | null
          storage_path: string
          updated_at: string
          uploaded_at: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          file_size?: number | null
          id?: string
          mime_type?: string | null
          name: string
          project_id: string
          revision?: string | null
          storage_path: string
          updated_at?: string
          uploaded_at?: string
          uploaded_by?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          file_size?: number | null
          id?: string
          mime_type?: string | null
          name?: string
          project_id?: string
          revision?: string | null
          storage_path?: string
          updated_at?: string
          uploaded_at?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_documents_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["project_id"]
          },
        ]
      }
      project_issues: {
        Row: {
          assigned_to: string | null
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          location: string | null
          priority: string
          project_id: string
          reported_by: string | null
          resolved_at: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          location?: string | null
          priority?: string
          project_id: string
          reported_by?: string | null
          resolved_at?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          location?: string | null
          priority?: string
          project_id?: string
          reported_by?: string | null
          resolved_at?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_issues_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["project_id"]
          },
        ]
      }
      project_members: {
        Row: {
          joined_at: string | null
          profile_id: string | null
          project_id: string | null
          project_members_id: string
          role_id: number | null
        }
        ComputedFields: never
        Insert: {
          joined_at?: string | null
          profile_id?: string | null
          project_id?: string | null
          project_members_id?: string
          role_id?: number | null
        }
        Update: {
          joined_at?: string | null
          profile_id?: string | null
          project_id?: string | null
          project_members_id?: string
          role_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "project_members_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "project_roles"
            referencedColumns: ["role_id"]
          },
          {
            foreignKeyName: "user_projects_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "user_projects_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["project_id"]
          },
        ]
      }
      project_partner_permissions: {
        Row: {
          id: string
          permission: string
          project_partner_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          permission: string
          project_partner_id: string
        }
        Update: {
          id?: string
          permission?: string
          project_partner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_partner_permissions_project_partner_id_fkey"
            columns: ["project_partner_id"]
            isOneToOne: false
            referencedRelation: "project_partners"
            referencedColumns: ["project_partner_id"]
          },
        ]
      }
      project_partners: {
        Row: {
          invited_at: string | null
          partner_id: string
          project_id: string
          project_partner_id: string
          role: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          invited_at?: string | null
          partner_id: string
          project_id: string
          project_partner_id?: string
          role?: string | null
          status?: string
        }
        Update: {
          invited_at?: string | null
          partner_id?: string
          project_id?: string
          project_partner_id?: string
          role?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_partners_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["partner_id"]
          },
          {
            foreignKeyName: "project_partners_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["project_id"]
          },
        ]
      }
      project_permissions: {
        Row: {
          created_at: string
          created_by: string | null
          permission_id: number
          profile_id: string
          project_id: string
          project_permission_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          permission_id: number
          profile_id: string
          project_id: string
          project_permission_id?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          permission_id?: number
          profile_id?: string
          project_id?: string
          project_permission_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_permissions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "project_permissions_permission_id_fkey"
            columns: ["permission_id"]
            isOneToOne: false
            referencedRelation: "permissions"
            referencedColumns: ["permission_id"]
          },
          {
            foreignKeyName: "project_permissions_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "project_permissions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["project_id"]
          },
        ]
      }
      project_phases: {
        Row: {
          actual_end: string | null
          actual_start: string | null
          created_at: string
          description: string | null
          name: string
          phase_id: string
          planned_end: string | null
          planned_start: string | null
          progress: number | null
          project_id: string
          sort_order: number | null
          status: string
          updated_at: string
          weight: number
        }
        ComputedFields: never
        Insert: {
          actual_end?: string | null
          actual_start?: string | null
          created_at?: string
          description?: string | null
          name: string
          phase_id?: string
          planned_end?: string | null
          planned_start?: string | null
          progress?: number | null
          project_id: string
          sort_order?: number | null
          status?: string
          updated_at?: string
          weight?: number
        }
        Update: {
          actual_end?: string | null
          actual_start?: string | null
          created_at?: string
          description?: string | null
          name?: string
          phase_id?: string
          planned_end?: string | null
          planned_start?: string | null
          progress?: number | null
          project_id?: string
          sort_order?: number | null
          status?: string
          updated_at?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "phases_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "project_phases_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["project_id"]
          },
        ]
      }
      project_procurement: {
        Row: {
          created_at: string
          created_by: string | null
          currency: string
          description: string | null
          expected_delivery: string | null
          id: string
          long_lead: boolean
          name: string
          project_id: string
          quantity: number | null
          required_by: string | null
          status: string
          supplier_name: string | null
          unit: string | null
          unit_cost: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          currency?: string
          description?: string | null
          expected_delivery?: string | null
          id?: string
          long_lead?: boolean
          name: string
          project_id: string
          quantity?: number | null
          required_by?: string | null
          status?: string
          supplier_name?: string | null
          unit?: string | null
          unit_cost?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          currency?: string
          description?: string | null
          expected_delivery?: string | null
          id?: string
          long_lead?: boolean
          name?: string
          project_id?: string
          quantity?: number | null
          required_by?: string | null
          status?: string
          supplier_name?: string | null
          unit?: string | null
          unit_cost?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_procurement_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["project_id"]
          },
        ]
      }
      project_resource_stock: {
        Row: {
          consumed_quantity: number
          project_id: string
          project_stock_id: string
          quantity: number
          reserved_quantity: number
          resource_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          consumed_quantity?: number
          project_id: string
          project_stock_id?: string
          quantity?: number
          reserved_quantity?: number
          resource_id: string
          updated_at?: string
        }
        Update: {
          consumed_quantity?: number
          project_id?: string
          project_stock_id?: string
          quantity?: number
          reserved_quantity?: number
          resource_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_resource_stock_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "project_resource_stock_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "resources"
            referencedColumns: ["resource_id"]
          },
        ]
      }
      project_roles: {
        Row: {
          created_at: string
          is_unique: boolean
          name: string
          role_id: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          is_unique?: boolean
          name: string
          role_id?: number
        }
        Update: {
          created_at?: string
          is_unique?: boolean
          name?: string
          role_id?: number
        }
        Relationships: []
      }
      project_safety_actions: {
        Row: {
          assigned_to: string | null
          completed_at: string | null
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          incident_id: string | null
          project_id: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          completed_at?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          incident_id?: string | null
          project_id: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          completed_at?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          incident_id?: string | null
          project_id?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_safety_actions_incident_id_fkey"
            columns: ["incident_id"]
            isOneToOne: false
            referencedRelation: "project_safety_incidents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_safety_actions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["project_id"]
          },
        ]
      }
      project_safety_incidents: {
        Row: {
          closed_at: string | null
          created_at: string
          description: string | null
          id: string
          incident_date: string
          location: string | null
          project_id: string
          reported_by: string | null
          severity: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          created_at?: string
          description?: string | null
          id?: string
          incident_date?: string
          location?: string | null
          project_id: string
          reported_by?: string | null
          severity?: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          closed_at?: string | null
          created_at?: string
          description?: string | null
          id?: string
          incident_date?: string
          location?: string | null
          project_id?: string
          reported_by?: string | null
          severity?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_safety_incidents_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["project_id"]
          },
        ]
      }
      project_site_photos: {
        Row: {
          caption: string | null
          created_at: string
          id: string
          project_id: string
          site_report_id: string | null
          storage_path: string
          taken_at: string | null
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          created_at?: string
          id?: string
          project_id: string
          site_report_id?: string | null
          storage_path: string
          taken_at?: string | null
          uploaded_by?: string | null
        }
        Update: {
          caption?: string | null
          created_at?: string
          id?: string
          project_id?: string
          site_report_id?: string | null
          storage_path?: string
          taken_at?: string | null
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_site_photos_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "project_site_photos_site_report_id_fkey"
            columns: ["site_report_id"]
            isOneToOne: false
            referencedRelation: "project_site_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      project_site_reports: {
        Row: {
          created_at: string
          created_by: string | null
          headcount: number | null
          id: string
          issues: string | null
          project_id: string
          report_date: string
          summary: string
          updated_at: string
          weather: string | null
          weather_delay: boolean
          work_performed: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          headcount?: number | null
          id?: string
          issues?: string | null
          project_id: string
          report_date?: string
          summary: string
          updated_at?: string
          weather?: string | null
          weather_delay?: boolean
          work_performed?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          headcount?: number | null
          id?: string
          issues?: string | null
          project_id?: string
          report_date?: string
          summary?: string
          updated_at?: string
          weather?: string | null
          weather_delay?: boolean
          work_performed?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_site_reports_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["project_id"]
          },
        ]
      }
      project_specialities: {
        Row: {
          created_at: string
          project_id: string
          speciality_id: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          project_id: string
          speciality_id: number
        }
        Update: {
          created_at?: string
          project_id?: string
          speciality_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "project_specialities_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "project_specialities_speciality_id_fkey"
            columns: ["speciality_id"]
            isOneToOne: false
            referencedRelation: "specialities"
            referencedColumns: ["speciality_id"]
          },
        ]
      }
      projects: {
        Row: {
          actual_end_date: string | null
          actual_start_date: string | null
          address_line_1: string | null
          address_line_2: string | null
          archived_at: string | null
          budget: number | null
          city: string | null
          client_id: string | null
          completion_percentage: number
          contract_number: string | null
          country: string | null
          created_at: string | null
          created_by: string | null
          description: string | null
          end_date: string | null
          estimated_cost: number | null
          external_reference: string | null
          image: string | null
          latitude: number | null
          longitude: number | null
          municipality: string
          project_category: string
          project_code: string
          project_id: string
          province: string | null
          start_date: string | null
          status: string | null
          title: string
          type: string | null
          updated_at: string | null
          urgency: string | null
        }
        ComputedFields: never
        Insert: {
          actual_end_date?: string | null
          actual_start_date?: string | null
          address_line_1?: string | null
          address_line_2?: string | null
          archived_at?: string | null
          budget?: number | null
          city?: string | null
          client_id?: string | null
          completion_percentage?: number
          contract_number?: string | null
          country?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          estimated_cost?: number | null
          external_reference?: string | null
          image?: string | null
          latitude?: number | null
          longitude?: number | null
          municipality: string
          project_category?: string
          project_code: string
          project_id?: string
          province?: string | null
          start_date?: string | null
          status?: string | null
          title: string
          type?: string | null
          updated_at?: string | null
          urgency?: string | null
        }
        Update: {
          actual_end_date?: string | null
          actual_start_date?: string | null
          address_line_1?: string | null
          address_line_2?: string | null
          archived_at?: string | null
          budget?: number | null
          city?: string | null
          client_id?: string | null
          completion_percentage?: number
          contract_number?: string | null
          country?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          estimated_cost?: number | null
          external_reference?: string | null
          image?: string | null
          latitude?: number | null
          longitude?: number | null
          municipality?: string
          project_category?: string
          project_code?: string
          project_id?: string
          province?: string | null
          start_date?: string | null
          status?: string | null
          title?: string
          type?: string | null
          updated_at?: string | null
          urgency?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "projects_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["client_id"]
          },
          {
            foreignKeyName: "projects_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      resource_assignments: {
        Row: {
          assigned_at: string
          assignment_id: string
          created_at: string
          created_by: string | null
          delivery_condition: string | null
          expected_return_at: string | null
          location_id: string | null
          notes: string | null
          profile_id: string | null
          project_id: string | null
          received_at: string | null
          received_confirmed: boolean
          resource_id: string
          return_condition: string | null
          returned_at: string | null
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          assignment_id?: string
          created_at?: string
          created_by?: string | null
          delivery_condition?: string | null
          expected_return_at?: string | null
          location_id?: string | null
          notes?: string | null
          profile_id?: string | null
          project_id?: string | null
          received_at?: string | null
          received_confirmed?: boolean
          resource_id: string
          return_condition?: string | null
          returned_at?: string | null
        }
        Update: {
          assigned_at?: string
          assignment_id?: string
          created_at?: string
          created_by?: string | null
          delivery_condition?: string | null
          expected_return_at?: string | null
          location_id?: string | null
          notes?: string | null
          profile_id?: string | null
          project_id?: string | null
          received_at?: string | null
          received_confirmed?: boolean
          resource_id?: string
          return_condition?: string | null
          returned_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "resource_assignments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "resource_assignments_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "resource_locations"
            referencedColumns: ["location_id"]
          },
          {
            foreignKeyName: "resource_assignments_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "resource_assignments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "resource_assignments_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "resources"
            referencedColumns: ["resource_id"]
          },
        ]
      }
      resource_attachments: {
        Row: {
          attachment_id: string
          attachment_type: string
          created_at: string
          file_name: string
          file_type: string | null
          file_url: string
          resource_id: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          attachment_id?: string
          attachment_type?: string
          created_at?: string
          file_name: string
          file_type?: string | null
          file_url: string
          resource_id: string
          uploaded_by?: string | null
        }
        Update: {
          attachment_id?: string
          attachment_type?: string
          created_at?: string
          file_name?: string
          file_type?: string | null
          file_url?: string
          resource_id?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "resource_attachments_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "resources"
            referencedColumns: ["resource_id"]
          },
          {
            foreignKeyName: "resource_attachments_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      resource_delivery_terms: {
        Row: {
          accepted: boolean
          accepted_at: string | null
          accepted_by: string | null
          assignment_id: string | null
          condition: string | null
          created_at: string
          created_by: string | null
          delivered_at: string
          delivery_id: string
          document_url: string | null
          notes: string | null
          photo_url: string | null
          resource_id: string
        }
        ComputedFields: never
        Insert: {
          accepted?: boolean
          accepted_at?: string | null
          accepted_by?: string | null
          assignment_id?: string | null
          condition?: string | null
          created_at?: string
          created_by?: string | null
          delivered_at?: string
          delivery_id?: string
          document_url?: string | null
          notes?: string | null
          photo_url?: string | null
          resource_id: string
        }
        Update: {
          accepted?: boolean
          accepted_at?: string | null
          accepted_by?: string | null
          assignment_id?: string | null
          condition?: string | null
          created_at?: string
          created_by?: string | null
          delivered_at?: string
          delivery_id?: string
          document_url?: string | null
          notes?: string | null
          photo_url?: string | null
          resource_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "resource_delivery_terms_accepted_by_fkey"
            columns: ["accepted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "resource_delivery_terms_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "resource_assignments"
            referencedColumns: ["assignment_id"]
          },
          {
            foreignKeyName: "resource_delivery_terms_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "resource_delivery_terms_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "resources"
            referencedColumns: ["resource_id"]
          },
        ]
      }
      resource_locations: {
        Row: {
          created_at: string
          location_id: string
          location_type: string
          name: string
          notes: string | null
          profile_id: string | null
          project_id: string | null
          supplier_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          location_id?: string
          location_type: string
          name: string
          notes?: string | null
          profile_id?: string | null
          project_id?: string | null
          supplier_id?: string | null
        }
        Update: {
          created_at?: string
          location_id?: string
          location_type?: string
          name?: string
          notes?: string | null
          profile_id?: string | null
          project_id?: string | null
          supplier_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "resource_locations_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "resource_locations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "resource_locations_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["supplier_id"]
          },
        ]
      }
      resource_maintenance: {
        Row: {
          completed_at: string | null
          condition_after: string | null
          condition_before: string | null
          cost: number | null
          created_at: string
          created_by: string | null
          description: string | null
          maintenance_id: string
          maintenance_type: string
          notes: string | null
          resource_id: string
          scheduled_date: string | null
          started_at: string | null
          supplier_id: string | null
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          condition_after?: string | null
          condition_before?: string | null
          cost?: number | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          maintenance_id?: string
          maintenance_type: string
          notes?: string | null
          resource_id: string
          scheduled_date?: string | null
          started_at?: string | null
          supplier_id?: string | null
        }
        Update: {
          completed_at?: string | null
          condition_after?: string | null
          condition_before?: string | null
          cost?: number | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          maintenance_id?: string
          maintenance_type?: string
          notes?: string | null
          resource_id?: string
          scheduled_date?: string | null
          started_at?: string | null
          supplier_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "resource_maintenance_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "resource_maintenance_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "resources"
            referencedColumns: ["resource_id"]
          },
          {
            foreignKeyName: "resource_maintenance_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["supplier_id"]
          },
        ]
      }
      resource_movements: {
        Row: {
          created_at: string
          created_by: string | null
          destination_location_id: string | null
          movement_date: string
          movement_id: string
          movement_type: string
          notes: string | null
          origin_location_id: string | null
          profile_id: string | null
          project_id: string | null
          quantity: number | null
          resource_id: string
          unit: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          destination_location_id?: string | null
          movement_date?: string
          movement_id?: string
          movement_type: string
          notes?: string | null
          origin_location_id?: string | null
          profile_id?: string | null
          project_id?: string | null
          quantity?: number | null
          resource_id: string
          unit?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          destination_location_id?: string | null
          movement_date?: string
          movement_id?: string
          movement_type?: string
          notes?: string | null
          origin_location_id?: string | null
          profile_id?: string | null
          project_id?: string | null
          quantity?: number | null
          resource_id?: string
          unit?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "resource_movements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "resource_movements_destination_location_id_fkey"
            columns: ["destination_location_id"]
            isOneToOne: false
            referencedRelation: "resource_locations"
            referencedColumns: ["location_id"]
          },
          {
            foreignKeyName: "resource_movements_origin_location_id_fkey"
            columns: ["origin_location_id"]
            isOneToOne: false
            referencedRelation: "resource_locations"
            referencedColumns: ["location_id"]
          },
          {
            foreignKeyName: "resource_movements_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "resource_movements_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "resource_movements_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "resources"
            referencedColumns: ["resource_id"]
          },
        ]
      }
      resource_stock: {
        Row: {
          average_unit_cost: number
          batch_number: string | null
          created_at: string
          current_quantity: number
          expiry_date: string | null
          minimum_quantity: number
          quantity_in_projects: number
          reserved_quantity: number
          resource_id: string
          stock_id: string
          supplier_id: string | null
          unit: string
          updated_at: string
          warehouse_id: string | null
        }
        ComputedFields: never
        Insert: {
          average_unit_cost?: number
          batch_number?: string | null
          created_at?: string
          current_quantity?: number
          expiry_date?: string | null
          minimum_quantity?: number
          quantity_in_projects?: number
          reserved_quantity?: number
          resource_id: string
          stock_id?: string
          supplier_id?: string | null
          unit: string
          updated_at?: string
          warehouse_id?: string | null
        }
        Update: {
          average_unit_cost?: number
          batch_number?: string | null
          created_at?: string
          current_quantity?: number
          expiry_date?: string | null
          minimum_quantity?: number
          quantity_in_projects?: number
          reserved_quantity?: number
          resource_id?: string
          stock_id?: string
          supplier_id?: string | null
          unit?: string
          updated_at?: string
          warehouse_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "resource_stock_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: true
            referencedRelation: "resources"
            referencedColumns: ["resource_id"]
          },
          {
            foreignKeyName: "resource_stock_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["supplier_id"]
          },
          {
            foreignKeyName: "resource_stock_warehouse_id_fkey"
            columns: ["warehouse_id"]
            isOneToOne: false
            referencedRelation: "resource_locations"
            referencedColumns: ["location_id"]
          },
        ]
      }
      resources: {
        Row: {
          acquisition_date: string | null
          acquisition_value: number | null
          asset_tag: string | null
          brand: string | null
          category: string | null
          condition_status: string
          created_at: string
          created_by: string | null
          description: string | null
          model: string | null
          name: string
          notes: string | null
          operational_status: string
          replacement_value: number | null
          resource_code: string
          resource_id: string
          resource_type: string
          serial_number: string | null
          unit_of_measure: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          acquisition_date?: string | null
          acquisition_value?: number | null
          asset_tag?: string | null
          brand?: string | null
          category?: string | null
          condition_status?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          model?: string | null
          name: string
          notes?: string | null
          operational_status?: string
          replacement_value?: number | null
          resource_code: string
          resource_id?: string
          resource_type: string
          serial_number?: string | null
          unit_of_measure?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          acquisition_date?: string | null
          acquisition_value?: number | null
          asset_tag?: string | null
          brand?: string | null
          category?: string | null
          condition_status?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          model?: string | null
          name?: string
          notes?: string | null
          operational_status?: string
          replacement_value?: number | null
          resource_code?: string
          resource_id?: string
          resource_type?: string
          serial_number?: string | null
          unit_of_measure?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "resources_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "resources_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      role_permissions: {
        Row: {
          permission_id: number
          role_id: number
          role_permission_id: number
        }
        ComputedFields: never
        Insert: {
          permission_id: number
          role_id: number
          role_permission_id?: number
        }
        Update: {
          permission_id?: number
          role_id?: number
          role_permission_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "role_permissions_permission_fkey"
            columns: ["permission_id"]
            isOneToOne: false
            referencedRelation: "permissions"
            referencedColumns: ["permission_id"]
          },
          {
            foreignKeyName: "role_permissions_role_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["role_id"]
          },
        ]
      }
      roles: {
        Row: {
          created_at: string
          description: string | null
          name: string | null
          role_id: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          name?: string | null
          role_id?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          name?: string | null
          role_id?: number
        }
        Relationships: []
      }
      settings_audit_logs: {
        Row: {
          action: string
          actor_profile_id: string | null
          audit_id: string
          created_at: string
          metadata: NonNullable<Json>
          new_value: Json | null
          previous_value: Json | null
          reason: string | null
          section: string
          setting_key: string
        }
        ComputedFields: never
        Insert: {
          action?: string
          actor_profile_id?: string | null
          audit_id?: string
          created_at?: string
          metadata?: NonNullable<Json>
          new_value?: Json | null
          previous_value?: Json | null
          reason?: string | null
          section: string
          setting_key: string
        }
        Update: {
          action?: string
          actor_profile_id?: string | null
          audit_id?: string
          created_at?: string
          metadata?: NonNullable<Json>
          new_value?: Json | null
          previous_value?: Json | null
          reason?: string | null
          section?: string
          setting_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "settings_audit_logs_actor_profile_id_fkey"
            columns: ["actor_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      specialities: {
        Row: {
          code: string
          created_at: string
          description: string | null
          is_active: boolean
          name: string
          sort_order: number
          speciality_id: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          description?: string | null
          is_active?: boolean
          name: string
          sort_order?: number
          speciality_id?: never
        }
        Update: {
          code?: string
          created_at?: string
          description?: string | null
          is_active?: boolean
          name?: string
          sort_order?: number
          speciality_id?: never
        }
        Relationships: []
      }
      submission_files: {
        Row: {
          created_at: string
          document_id: string | null
          file_name: string
          file_size: number | null
          file_type: string | null
          file_url: string | null
          storage_path: string | null
          submission_file_id: string
          submission_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          document_id?: string | null
          file_name: string
          file_size?: number | null
          file_type?: string | null
          file_url?: string | null
          storage_path?: string | null
          submission_file_id?: string
          submission_id: string
        }
        Update: {
          created_at?: string
          document_id?: string | null
          file_name?: string
          file_size?: number | null
          file_type?: string | null
          file_url?: string | null
          storage_path?: string | null
          submission_file_id?: string
          submission_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "submission_files_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["document_id"]
          },
          {
            foreignKeyName: "submission_files_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "submissions"
            referencedColumns: ["submission_id"]
          },
        ]
      }
      submissions: {
        Row: {
          created_at: string
          description: string | null
          due_date: string | null
          notes: string | null
          project_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          revision_number: number
          status: string
          submission_id: string
          submitted_at: string
          submitted_by: string
          task_id: string | null
          title: string
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          due_date?: string | null
          notes?: string | null
          project_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          revision_number?: number
          status?: string
          submission_id?: string
          submitted_at?: string
          submitted_by: string
          task_id?: string | null
          title: string
          type: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          due_date?: string | null
          notes?: string | null
          project_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          revision_number?: number
          status?: string
          submission_id?: string
          submitted_at?: string
          submitted_by?: string
          task_id?: string | null
          title?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "submissions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "submissions_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "submissions_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      supplier_activity: {
        Row: {
          activity_id: string
          activity_type: string
          actor_id: string | null
          created_at: string
          description: string
          metadata: NonNullable<Json>
          supplier_id: string
        }
        ComputedFields: never
        Insert: {
          activity_id?: string
          activity_type: string
          actor_id?: string | null
          created_at?: string
          description: string
          metadata?: NonNullable<Json>
          supplier_id: string
        }
        Update: {
          activity_id?: string
          activity_type?: string
          actor_id?: string | null
          created_at?: string
          description?: string
          metadata?: NonNullable<Json>
          supplier_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_activity_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "supplier_activity_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["supplier_id"]
          },
        ]
      }
      supplier_documents: {
        Row: {
          created_at: string
          document_type: string | null
          expires_at: string | null
          file_url: string | null
          status: string
          supplier_document_id: string
          supplier_id: string
          title: string
          updated_at: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          document_type?: string | null
          expires_at?: string | null
          file_url?: string | null
          status?: string
          supplier_document_id?: string
          supplier_id: string
          title: string
          updated_at?: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          document_type?: string | null
          expires_at?: string | null
          file_url?: string | null
          status?: string
          supplier_document_id?: string
          supplier_id?: string
          title?: string
          updated_at?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "supplier_documents_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["supplier_id"]
          },
          {
            foreignKeyName: "supplier_documents_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      supplier_evaluations: {
        Row: {
          comment: string | null
          communication: number
          created_at: string
          delivery: number
          evaluated_by: string | null
          evaluation_id: string
          price: number
          project_id: string | null
          quality: number
          reliability: number
          supplier_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          communication: number
          created_at?: string
          delivery: number
          evaluated_by?: string | null
          evaluation_id?: string
          price: number
          project_id?: string | null
          quality: number
          reliability: number
          supplier_id: string
          updated_at?: string
        }
        Update: {
          comment?: string | null
          communication?: number
          created_at?: string
          delivery?: number
          evaluated_by?: string | null
          evaluation_id?: string
          price?: number
          project_id?: string | null
          quality?: number
          reliability?: number
          supplier_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_evaluations_evaluated_by_fkey"
            columns: ["evaluated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "supplier_evaluations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "supplier_evaluations_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["supplier_id"]
          },
        ]
      }
      supplier_projects: {
        Row: {
          created_at: string
          project_id: string
          supplier_id: string
          supplier_project_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          project_id: string
          supplier_id: string
          supplier_project_id?: string
        }
        Update: {
          created_at?: string
          project_id?: string
          supplier_id?: string
          supplier_project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_projects_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "supplier_projects_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["supplier_id"]
          },
        ]
      }
      suppliers: {
        Row: {
          address_line_1: string | null
          category: string | null
          city: string | null
          country: string | null
          created_at: string
          email: string | null
          nif: string | null
          person_of_contact: string | null
          phone_number: string | null
          rating: number | null
          status: string
          sub_category: string | null
          supplier_id: string
          supplier_name: string
          tags: Json | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address_line_1?: string | null
          category?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          email?: string | null
          nif?: string | null
          person_of_contact?: string | null
          phone_number?: string | null
          rating?: number | null
          status?: string
          sub_category?: string | null
          supplier_id?: string
          supplier_name: string
          tags?: Json | null
          updated_at?: string
        }
        Update: {
          address_line_1?: string | null
          category?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          email?: string | null
          nif?: string | null
          person_of_contact?: string | null
          phone_number?: string | null
          rating?: number | null
          status?: string
          sub_category?: string | null
          supplier_id?: string
          supplier_name?: string
          tags?: Json | null
          updated_at?: string
        }
        Relationships: []
      }
      task_columns: {
        Row: {
          column_id: string
          created_at: string
          is_completed: boolean
          name: string
          position: number
          profile_id: string | null
          project_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          column_id?: string
          created_at?: string
          is_completed?: boolean
          name: string
          position?: number
          profile_id?: string | null
          project_id?: string | null
          updated_at?: string
        }
        Update: {
          column_id?: string
          created_at?: string
          is_completed?: boolean
          name?: string
          position?: number
          profile_id?: string | null
          project_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_columns_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "task_columns_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["project_id"]
          },
        ]
      }
      task_members: {
        Row: {
          created_at: string
          profile_id: string
          task_id: string
          task_member_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          profile_id: string
          task_id: string
          task_member_id?: string
        }
        Update: {
          created_at?: string
          profile_id?: string
          task_id?: string
          task_member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_members_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "task_members_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["task_id"]
          },
        ]
      }
      tasks: {
        Row: {
          actual_hours: number | null
          column_id: string | null
          completed: boolean
          created_at: string
          created_by: string | null
          description: string | null
          due_date: string | null
          estimated_hours: number | null
          phase_id: string | null
          position: number
          priority: string
          project_id: string | null
          review_notes: string | null
          review_status: string
          reviewed_at: string | null
          reviewed_by: string | null
          stage_id: string | null
          start_date: string | null
          status: string | null
          submitted_at: string | null
          task_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actual_hours?: number | null
          column_id?: string | null
          completed?: boolean
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          estimated_hours?: number | null
          phase_id?: string | null
          position?: number
          priority?: string
          project_id?: string | null
          review_notes?: string | null
          review_status?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          stage_id?: string | null
          start_date?: string | null
          status?: string | null
          submitted_at?: string | null
          task_id?: string
          title: string
          updated_at?: string
        }
        Update: {
          actual_hours?: number | null
          column_id?: string | null
          completed?: boolean
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          estimated_hours?: number | null
          phase_id?: string | null
          position?: number
          priority?: string
          project_id?: string | null
          review_notes?: string | null
          review_status?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          stage_id?: string | null
          start_date?: string | null
          status?: string | null
          submitted_at?: string | null
          task_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_column_id_fkey"
            columns: ["column_id"]
            isOneToOne: false
            referencedRelation: "task_columns"
            referencedColumns: ["column_id"]
          },
          {
            foreignKeyName: "tasks_phase_id_fkey"
            columns: ["phase_id"]
            isOneToOne: false
            referencedRelation: "project_phases"
            referencedColumns: ["phase_id"]
          },
          {
            foreignKeyName: "tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "tasks_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "phase_stages"
            referencedColumns: ["stage_id"]
          },
        ]
      }
      user_permission_overrides: {
        Row: {
          created_at: string
          created_by: string | null
          effect: string
          override_id: string
          permission_id: number
          profile_id: string
          reason: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          effect: string
          override_id?: string
          permission_id: number
          profile_id: string
          reason?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          effect?: string
          override_id?: string
          permission_id?: number
          profile_id?: string
          reason?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_permission_overrides_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
          {
            foreignKeyName: "user_permission_overrides_permission_id_fkey"
            columns: ["permission_id"]
            isOneToOne: false
            referencedRelation: "permissions"
            referencedColumns: ["permission_id"]
          },
          {
            foreignKeyName: "user_permission_overrides_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
        ]
      }
      user_settings: {
        Row: {
          calendar_default_meeting_duration: number
          calendar_default_view: string
          calendar_reminder_minutes: number
          compact_mode: boolean
          created_at: string
          language: string
          notify_approvals: boolean
          notify_attendance: boolean
          notify_deadlines: boolean
          notify_email: boolean
          notify_mentions: boolean
          notify_messages: boolean
          notify_project_updates: boolean
          notify_task_assignments: boolean
          profile_id: string
          theme: string
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          calendar_default_meeting_duration?: number
          calendar_default_view?: string
          calendar_reminder_minutes?: number
          compact_mode?: boolean
          created_at?: string
          language?: string
          notify_approvals?: boolean
          notify_attendance?: boolean
          notify_deadlines?: boolean
          notify_email?: boolean
          notify_mentions?: boolean
          notify_messages?: boolean
          notify_project_updates?: boolean
          notify_task_assignments?: boolean
          profile_id: string
          theme?: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          calendar_default_meeting_duration?: number
          calendar_default_view?: string
          calendar_reminder_minutes?: number
          compact_mode?: boolean
          created_at?: string
          language?: string
          notify_approvals?: boolean
          notify_attendance?: boolean
          notify_deadlines?: boolean
          notify_email?: boolean
          notify_mentions?: boolean
          notify_messages?: boolean
          notify_project_updates?: boolean
          notify_task_assignments?: boolean
          profile_id?: string
          theme?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_settings_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["profile_id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_access_project_document_storage: {
        Args: { p_name: string }
        Returns: boolean
      }
      create_contact_submission_with_specialities: {
        Args: {
          p_email: string
          p_image_path: string
          p_message: string
          p_name: string
          p_phone: string
          p_speciality_codes: string[]
          p_urgency: string
        }
        Returns: string
      }
      create_missing_project_conversations: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      create_project_with_specialities: {
        Args: { p_project: Json; p_specialities: string[] }
        Returns: {
          actual_end_date: string | null
          actual_start_date: string | null
          address_line_1: string | null
          address_line_2: string | null
          archived_at: string | null
          budget: number | null
          city: string | null
          client_id: string | null
          completion_percentage: number
          contract_number: string | null
          country: string | null
          created_at: string | null
          created_by: string | null
          description: string | null
          end_date: string | null
          estimated_cost: number | null
          external_reference: string | null
          image: string | null
          latitude: number | null
          longitude: number | null
          municipality: string
          project_category: string
          project_code: string
          project_id: string
          province: string | null
          start_date: string | null
          status: string | null
          title: string
          type: string | null
          updated_at: string | null
          urgency: string | null
        }
        SetofOptions: {
          from: "*"
          to: "projects"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      get_chat_summaries: {
        Args: { p_conversation_ids: string[] }
        Returns: {
          conversation_id: string
          last_message: string
          last_message_at: string
          unread_count: number
        }[]
      }
      has_management_permission: {
        Args: { requested_permission: string }
        Returns: boolean
      }
      mark_conversation_read: {
        Args: { p_conversation_id: string }
        Returns: Json
      }
      recalculate_phase_stage_progress: {
        Args: { p_stage_id: string }
        Returns: undefined
      }
      recalculate_project_completion: {
        Args: { p_project_id: string }
        Returns: undefined
      }
      recalculate_project_phase_progress: {
        Args: { p_phase_id: string }
        Returns: undefined
      }
      review_task_work: {
        Args: { p_decision: string; p_notes?: string; p_submission_id: string }
        Returns: string
      }
      submit_task_work: {
        Args: { p_notes?: string; p_task_id: string }
        Returns: string
      }
      sync_calendar_deadlines: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      sync_project_deadline: {
        Args: { p_project_id: string }
        Returns: undefined
      }
      sync_task_deadline: { Args: { p_task_id: string }; Returns: undefined }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
