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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          id: string
          key: string
          updated_at: string
          updated_by: string | null
          value: Json
        }
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          key: string
          updated_at?: string
          updated_by?: string | null
          value: Json
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action_type: string
          created_at: string
          details: Json | null
          entity_id: string | null
          entity_type: string
          id: string
          ip_address: string | null
          user_agent: string | null
          user_id: string
        }
        Insert: {
          action_type: string
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type: string
          id?: string
          ip_address?: string | null
          user_agent?: string | null
          user_id: string
        }
        Update: {
          action_type?: string
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type?: string
          id?: string
          ip_address?: string | null
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      bank_accounts: {
        Row: {
          account_holder_name: string
          account_number: string
          account_type: string | null
          bank_name: string | null
          branch_name: string | null
          created_at: string
          id: string
          ifsc_code: string
          is_primary: boolean | null
          is_verified: boolean | null
          updated_at: string
          user_id: string
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          account_holder_name: string
          account_number: string
          account_type?: string | null
          bank_name?: string | null
          branch_name?: string | null
          created_at?: string
          id?: string
          ifsc_code: string
          is_primary?: boolean | null
          is_verified?: boolean | null
          updated_at?: string
          user_id: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          account_holder_name?: string
          account_number?: string
          account_type?: string | null
          bank_name?: string | null
          branch_name?: string | null
          created_at?: string
          id?: string
          ifsc_code?: string
          is_primary?: boolean | null
          is_verified?: boolean | null
          updated_at?: string
          user_id?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: []
      }
      branding_settings: {
        Row: {
          created_at: string | null
          id: string
          setting_key: string
          setting_value: Json
          updated_at: string | null
          updated_by: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          setting_key: string
          setting_value: Json
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          setting_key?: string
          setting_value?: Json
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: []
      }
      commission_rules: {
        Row: {
          course_id: string | null
          created_at: string | null
          first_sale_value: number
          id: string
          is_active: boolean | null
          is_global: boolean | null
          recurring_value: number
          reseller_id: string | null
          rule_type: string
          updated_at: string | null
        }
        Insert: {
          course_id?: string | null
          created_at?: string | null
          first_sale_value?: number
          id?: string
          is_active?: boolean | null
          is_global?: boolean | null
          recurring_value?: number
          reseller_id?: string | null
          rule_type: string
          updated_at?: string | null
        }
        Update: {
          course_id?: string | null
          created_at?: string | null
          first_sale_value?: number
          id?: string
          is_active?: boolean | null
          is_global?: boolean | null
          recurring_value?: number
          reseller_id?: string | null
          rule_type?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "commission_rules_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      commissions: {
        Row: {
          adjustment_reason: string | null
          approved_at: string | null
          approved_by: string | null
          commission_amount: number
          commission_rate: number
          commission_rule_id: string | null
          commission_type: string
          created_at: string | null
          gross_amount: number
          hold_until: string | null
          id: string
          order_id: string
          paid_at: string | null
          reseller_id: string
          status: string | null
          updated_at: string | null
        }
        Insert: {
          adjustment_reason?: string | null
          approved_at?: string | null
          approved_by?: string | null
          commission_amount: number
          commission_rate: number
          commission_rule_id?: string | null
          commission_type: string
          created_at?: string | null
          gross_amount: number
          hold_until?: string | null
          id?: string
          order_id: string
          paid_at?: string | null
          reseller_id: string
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          adjustment_reason?: string | null
          approved_at?: string | null
          approved_by?: string | null
          commission_amount?: number
          commission_rate?: number
          commission_rule_id?: string | null
          commission_type?: string
          created_at?: string | null
          gross_amount?: number
          hold_until?: string | null
          id?: string
          order_id?: string
          paid_at?: string | null
          reseller_id?: string
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "commissions_commission_rule_id_fkey"
            columns: ["commission_rule_id"]
            isOneToOne: false
            referencedRelation: "commission_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commissions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      course_categories: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      course_tags: {
        Row: {
          course_id: string | null
          created_at: string | null
          id: string
          tag_id: string | null
        }
        Insert: {
          course_id?: string | null
          created_at?: string | null
          id?: string
          tag_id?: string | null
        }
        Update: {
          course_id?: string | null
          created_at?: string | null
          id?: string
          tag_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "course_tags_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "product_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          category_id: string | null
          commission_type: string | null
          commission_value: number | null
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          price: number
          sale_price: number | null
          thumbnail_url: string | null
          updated_at: string | null
        }
        Insert: {
          category_id?: string | null
          commission_type?: string | null
          commission_value?: number | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          price?: number
          sale_price?: number | null
          thumbnail_url?: string | null
          updated_at?: string | null
        }
        Update: {
          category_id?: string | null
          commission_type?: string | null
          commission_value?: number | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          price?: number
          sale_price?: number | null
          thumbnail_url?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "courses_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "course_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      kyc_verifications: {
        Row: {
          admin_read_at: string | null
          created_at: string
          document_number: string | null
          document_type: string
          document_url: string | null
          id: string
          rejection_reason: string | null
          status: string
          updated_at: string
          user_id: string
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          admin_read_at?: string | null
          created_at?: string
          document_number?: string | null
          document_type: string
          document_url?: string | null
          id?: string
          rejection_reason?: string | null
          status?: string
          updated_at?: string
          user_id: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          admin_read_at?: string | null
          created_at?: string
          document_number?: string | null
          document_type?: string
          document_url?: string | null
          id?: string
          rejection_reason?: string | null
          status?: string
          updated_at?: string
          user_id?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: []
      }
      marketing_materials: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          download_count: number | null
          file_url: string | null
          id: string
          is_active: boolean | null
          thumbnail_url: string | null
          title: string
          type: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          download_count?: number | null
          file_url?: string | null
          id?: string
          is_active?: boolean | null
          thumbnail_url?: string | null
          title: string
          type?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          download_count?: number | null
          file_url?: string | null
          id?: string
          is_active?: boolean | null
          thumbnail_url?: string | null
          title?: string
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      notification_logs: {
        Row: {
          body: string
          channel: string
          created_at: string
          error_message: string | null
          id: string
          recipient_address: string
          recipient_id: string | null
          sent_at: string | null
          status: string | null
          subject: string | null
          template_id: string | null
        }
        Insert: {
          body: string
          channel: string
          created_at?: string
          error_message?: string | null
          id?: string
          recipient_address: string
          recipient_id?: string | null
          sent_at?: string | null
          status?: string | null
          subject?: string | null
          template_id?: string | null
        }
        Update: {
          body?: string
          channel?: string
          created_at?: string
          error_message?: string | null
          id?: string
          recipient_address?: string
          recipient_id?: string | null
          sent_at?: string | null
          status?: string | null
          subject?: string | null
          template_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notification_logs_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "notification_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_templates: {
        Row: {
          body: string
          channel: string
          created_at: string
          display_end: string | null
          display_start: string | null
          id: string
          image_url: string | null
          is_active: boolean | null
          name: string
          notification_type: string | null
          popup_duration: number | null
          secondary_image_url: string | null
          show_effects: boolean | null
          subject: string | null
          target_pincodes: string[] | null
          target_states: string[] | null
          updated_at: string
          variables: Json | null
        }
        Insert: {
          body: string
          channel?: string
          created_at?: string
          display_end?: string | null
          display_start?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          name: string
          notification_type?: string | null
          popup_duration?: number | null
          secondary_image_url?: string | null
          show_effects?: boolean | null
          subject?: string | null
          target_pincodes?: string[] | null
          target_states?: string[] | null
          updated_at?: string
          variables?: Json | null
        }
        Update: {
          body?: string
          channel?: string
          created_at?: string
          display_end?: string | null
          display_start?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          name?: string
          notification_type?: string | null
          popup_duration?: number | null
          secondary_image_url?: string | null
          show_effects?: boolean | null
          subject?: string | null
          target_pincodes?: string[] | null
          target_states?: string[] | null
          updated_at?: string
          variables?: Json | null
        }
        Relationships: []
      }
      orders: {
        Row: {
          admin_read_at: string | null
          amount: number
          course_id: string | null
          created_at: string | null
          customer_email: string
          customer_name: string
          customer_phone: string | null
          discount_amount: number | null
          final_amount: number
          id: string
          is_first_sale: boolean | null
          order_number: string
          order_status: string | null
          payment_method: string | null
          payment_reference: string | null
          payment_status: string | null
          reseller_id: string | null
          updated_at: string | null
        }
        Insert: {
          admin_read_at?: string | null
          amount: number
          course_id?: string | null
          created_at?: string | null
          customer_email: string
          customer_name: string
          customer_phone?: string | null
          discount_amount?: number | null
          final_amount: number
          id?: string
          is_first_sale?: boolean | null
          order_number: string
          order_status?: string | null
          payment_method?: string | null
          payment_reference?: string | null
          payment_status?: string | null
          reseller_id?: string | null
          updated_at?: string | null
        }
        Update: {
          admin_read_at?: string | null
          amount?: number
          course_id?: string | null
          created_at?: string | null
          customer_email?: string
          customer_name?: string
          customer_phone?: string | null
          discount_amount?: number | null
          final_amount?: number
          id?: string
          is_first_sale?: boolean | null
          order_number?: string
          order_status?: string | null
          payment_method?: string | null
          payment_reference?: string | null
          payment_status?: string | null
          reseller_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      payout_requests: {
        Row: {
          amount: number
          bank_account_name: string | null
          bank_account_number: string | null
          bank_ifsc: string | null
          created_at: string
          id: string
          payment_method: string
          processed_at: string | null
          processed_by: string | null
          rejection_reason: string | null
          reseller_id: string
          status: string
          transaction_reference: string | null
          updated_at: string
          upi_id: string | null
        }
        Insert: {
          amount: number
          bank_account_name?: string | null
          bank_account_number?: string | null
          bank_ifsc?: string | null
          created_at?: string
          id?: string
          payment_method?: string
          processed_at?: string | null
          processed_by?: string | null
          rejection_reason?: string | null
          reseller_id: string
          status?: string
          transaction_reference?: string | null
          updated_at?: string
          upi_id?: string | null
        }
        Update: {
          amount?: number
          bank_account_name?: string | null
          bank_account_number?: string | null
          bank_ifsc?: string | null
          created_at?: string
          id?: string
          payment_method?: string
          processed_at?: string | null
          processed_by?: string | null
          rejection_reason?: string | null
          reseller_id?: string
          status?: string
          transaction_reference?: string | null
          updated_at?: string
          upi_id?: string | null
        }
        Relationships: []
      }
      popup_dismissals: {
        Row: {
          created_at: string | null
          dismissed_on: string
          id: string
          template_id: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          dismissed_on?: string
          id?: string
          template_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          dismissed_on?: string
          id?: string
          template_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "popup_dismissals_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "notification_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      product_tags: {
        Row: {
          badge_color: string
          badge_text_color: string | null
          created_at: string | null
          discount_percentage: number | null
          id: string
          is_active: boolean | null
          name: string
          updated_at: string | null
        }
        Insert: {
          badge_color?: string
          badge_text_color?: string | null
          created_at?: string | null
          discount_percentage?: number | null
          id?: string
          is_active?: boolean | null
          name: string
          updated_at?: string | null
        }
        Update: {
          badge_color?: string
          badge_text_color?: string | null
          created_at?: string | null
          discount_percentage?: number | null
          id?: string
          is_active?: boolean | null
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bank_details: Json | null
          created_at: string
          email: string
          full_name: string
          id: string
          is_active: boolean | null
          kyc_documents: Json | null
          kyc_status: string | null
          phone: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          bank_details?: Json | null
          created_at?: string
          email: string
          full_name: string
          id?: string
          is_active?: boolean | null
          kyc_documents?: Json | null
          kyc_status?: string | null
          phone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          bank_details?: Json | null
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          is_active?: boolean | null
          kyc_documents?: Json | null
          kyc_status?: string | null
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reseller_details: {
        Row: {
          aadhaar_back_url: string | null
          aadhaar_document_url: string | null
          aadhaar_front_url: string | null
          aadhaar_number: string | null
          aadhaar_verified: boolean | null
          admin_read_at: string | null
          affiliate_link: string | null
          created_at: string
          id: string
          kyc_approval_acknowledged: boolean | null
          kyc_status: string | null
          kyc_verified_at: string | null
          kyc_verified_by: string | null
          pan_document_url: string | null
          pan_number: string | null
          pan_verified: boolean | null
          pincode: string | null
          profile_photo_url: string | null
          referral_code: string
          referred_by_code: string | null
          region: string | null
          sales_count: number | null
          state: string | null
          total_earnings: number | null
          total_sales: number | null
          user_id: string
          validity_expires_at: string | null
          wallet_balance: number | null
        }
        Insert: {
          aadhaar_back_url?: string | null
          aadhaar_document_url?: string | null
          aadhaar_front_url?: string | null
          aadhaar_number?: string | null
          aadhaar_verified?: boolean | null
          admin_read_at?: string | null
          affiliate_link?: string | null
          created_at?: string
          id?: string
          kyc_approval_acknowledged?: boolean | null
          kyc_status?: string | null
          kyc_verified_at?: string | null
          kyc_verified_by?: string | null
          pan_document_url?: string | null
          pan_number?: string | null
          pan_verified?: boolean | null
          pincode?: string | null
          profile_photo_url?: string | null
          referral_code: string
          referred_by_code?: string | null
          region?: string | null
          sales_count?: number | null
          state?: string | null
          total_earnings?: number | null
          total_sales?: number | null
          user_id: string
          validity_expires_at?: string | null
          wallet_balance?: number | null
        }
        Update: {
          aadhaar_back_url?: string | null
          aadhaar_document_url?: string | null
          aadhaar_front_url?: string | null
          aadhaar_number?: string | null
          aadhaar_verified?: boolean | null
          admin_read_at?: string | null
          affiliate_link?: string | null
          created_at?: string
          id?: string
          kyc_approval_acknowledged?: boolean | null
          kyc_status?: string | null
          kyc_verified_at?: string | null
          kyc_verified_by?: string | null
          pan_document_url?: string | null
          pan_number?: string | null
          pan_verified?: boolean | null
          pincode?: string | null
          profile_photo_url?: string | null
          referral_code?: string
          referred_by_code?: string | null
          region?: string | null
          sales_count?: number | null
          state?: string | null
          total_earnings?: number | null
          total_sales?: number | null
          user_id?: string
          validity_expires_at?: string | null
          wallet_balance?: number | null
        }
        Relationships: []
      }
      support_tickets: {
        Row: {
          admin_read_at: string | null
          assigned_to: string | null
          category: string
          created_at: string
          description: string
          id: string
          priority: string
          resolved_at: string | null
          resolved_by: string | null
          status: string
          subject: string
          ticket_number: string
          updated_at: string
          user_id: string
        }
        Insert: {
          admin_read_at?: string | null
          assigned_to?: string | null
          category?: string
          created_at?: string
          description: string
          id?: string
          priority?: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          subject: string
          ticket_number: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_read_at?: string | null
          assigned_to?: string | null
          category?: string
          created_at?: string
          description?: string
          id?: string
          priority?: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          subject?: string
          ticket_number?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ticket_messages: {
        Row: {
          created_at: string
          id: string
          is_internal: boolean | null
          message: string
          sender_id: string
          ticket_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_internal?: boolean | null
          message: string
          sender_id: string
          ticket_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_internal?: boolean | null
          message?: string
          sender_id?: string
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_messages_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          assigned_by: string | null
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          assigned_by?: string | null
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          assigned_by?: string | null
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      wallet_transactions: {
        Row: {
          amount: number
          balance_after: number
          balance_before: number
          created_at: string
          description: string | null
          id: string
          reference_id: string | null
          reference_type: string | null
          reseller_id: string
          type: string
        }
        Insert: {
          amount: number
          balance_after?: number
          balance_before?: number
          created_at?: string
          description?: string | null
          id?: string
          reference_id?: string | null
          reference_type?: string | null
          reseller_id: string
          type: string
        }
        Update: {
          amount?: number
          balance_after?: number
          balance_before?: number
          created_at?: string
          description?: string | null
          id?: string
          reference_id?: string | null
          reference_type?: string | null
          reseller_id?: string
          type?: string
        }
        Relationships: []
      }
      website_content: {
        Row: {
          content: Json
          created_at: string | null
          id: string
          is_active: boolean | null
          section_key: string
          sort_order: number | null
          updated_at: string | null
        }
        Insert: {
          content?: Json
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          section_key: string
          sort_order?: number | null
          updated_at?: string | null
        }
        Update: {
          content?: Json
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          section_key?: string
          sort_order?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_user_role: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "super_admin" | "manager" | "reseller" | "finance" | "support"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["super_admin", "manager", "reseller", "finance", "support"],
    },
  },
} as const
