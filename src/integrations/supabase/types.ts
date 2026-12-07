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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      admin_accounts: {
        Row: {
          created_at: string
          decided_at: string | null
          decided_by: string | null
          email: string
          is_super: boolean
          status: string
          user_id: string
          username: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          email: string
          is_super?: boolean
          status?: string
          user_id: string
          username: string
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          email?: string
          is_super?: boolean
          status?: string
          user_id?: string
          username?: string
        }
        Relationships: []
      }
      admin_activity_log: {
        Row: {
          action: string
          actor_email: string | null
          actor_id: string | null
          actor_username: string
          created_at: string
          details: NonNullable<Json>
          id: string
          new_status: string | null
          previous_status: string | null
          record_ref: string | null
          section: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_email?: string | null
          actor_id?: string | null
          actor_username: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          new_status?: string | null
          previous_status?: string | null
          record_ref?: string | null
          section: string
        }
        Update: {
          action?: string
          actor_email?: string | null
          actor_id?: string | null
          actor_username?: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          new_status?: string | null
          previous_status?: string | null
          record_ref?: string | null
          section?: string
        }
        Relationships: []
      }
      exam_entitlements: {
        Row: {
          created_at: string
          expires_at: string | null
          id: string
          order_id: string
          product_id: string
          revoked: boolean
          starts_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string | null
          id?: string
          order_id: string
          product_id: string
          revoked?: boolean
          starts_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          id?: string
          order_id?: string
          product_id?: string
          revoked?: boolean
          starts_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_entitlements_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "exam_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_entitlements_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "exam_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_entitlements_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "public_store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_files: {
        Row: {
          created_at: string
          exam_body: string | null
          file_path: string
          id: string
          paper: string | null
          product_id: string
          source_note: string | null
          status: string
          subject: string | null
          title: string
          year: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exam_body?: string | null
          file_path: string
          id?: string
          paper?: string | null
          product_id: string
          source_note?: string | null
          status?: string
          subject?: string | null
          title: string
          year?: string | null
        }
        Update: {
          created_at?: string
          exam_body?: string | null
          file_path?: string
          id?: string
          paper?: string | null
          product_id?: string
          source_note?: string | null
          status?: string
          subject?: string | null
          title?: string
          year?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "exam_files_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "exam_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_files_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "public_store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_order_events: {
        Row: {
          actor: string | null
          created_at: string
          event: string
          id: string
          note: string | null
          order_id: string
        }
        ComputedFields: never
        Insert: {
          actor?: string | null
          created_at?: string
          event: string
          id?: string
          note?: string | null
          order_id: string
        }
        Update: {
          actor?: string | null
          created_at?: string
          event?: string
          id?: string
          note?: string | null
          order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "exam_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_orders: {
        Row: {
          amount: number
          category: string | null
          confirmed_at: string | null
          confirmed_by: string | null
          created_at: string
          delivered_at: string | null
          delivered_by: string | null
          delivery_status: string
          id: string
          order_code: string
          payment_reference: string | null
          payment_status: string
          product_id: string | null
          product_kind: string
          product_name: string
          receipt_path: string | null
          receipt_uploaded_at: string | null
          refund_eligibility_reason: string | null
          refund_status: string
          rejected_at: string | null
          rejected_by: string | null
          rejection_reason: string | null
          session: string | null
          student_email: string
          student_name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category?: string | null
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          delivered_at?: string | null
          delivered_by?: string | null
          delivery_status?: string
          id?: string
          order_code: string
          payment_reference?: string | null
          payment_status?: string
          product_id?: string | null
          product_kind: string
          product_name: string
          receipt_path?: string | null
          receipt_uploaded_at?: string | null
          refund_eligibility_reason?: string | null
          refund_status?: string
          rejected_at?: string | null
          rejected_by?: string | null
          rejection_reason?: string | null
          session?: string | null
          student_email?: string
          student_name?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          category?: string | null
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          delivered_at?: string | null
          delivered_by?: string | null
          delivery_status?: string
          id?: string
          order_code?: string
          payment_reference?: string | null
          payment_status?: string
          product_id?: string | null
          product_kind?: string
          product_name?: string
          receipt_path?: string | null
          receipt_uploaded_at?: string | null
          refund_eligibility_reason?: string | null
          refund_status?: string
          rejected_at?: string | null
          rejected_by?: string | null
          rejection_reason?: string | null
          session?: string | null
          student_email?: string
          student_name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_orders_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "exam_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_orders_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "public_store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_products: {
        Row: {
          active: boolean
          category: string | null
          created_at: string
          description: string | null
          duration_months: number | null
          id: string
          kind: string
          name: string
          price: number
          session: string | null
          sort_order: number
          store_exam: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category?: string | null
          created_at?: string
          description?: string | null
          duration_months?: number | null
          id?: string
          kind?: string
          name: string
          price: number
          session?: string | null
          sort_order?: number
          store_exam?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          category?: string | null
          created_at?: string
          description?: string | null
          duration_months?: number | null
          id?: string
          kind?: string
          name?: string
          price?: number
          session?: string | null
          sort_order?: number
          store_exam?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      jamb_cbt_attempts: {
        Row: {
          attempted_questions: number
          completed_at: string
          correct_answers: number
          created_at: string
          exam: string
          id: string
          incorrect_answers: number
          percentage: number
          question_results: NonNullable<Json>
          score: number
          session_id: string
          subject_results: NonNullable<Json>
          subjects: string[]
          total_questions: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempted_questions: number
          completed_at?: string
          correct_answers: number
          created_at?: string
          exam?: string
          id?: string
          incorrect_answers: number
          percentage: number
          question_results: NonNullable<Json>
          score: number
          session_id: string
          subject_results?: NonNullable<Json>
          subjects: string[]
          total_questions: number
          user_id: string
        }
        Update: {
          attempted_questions?: number
          completed_at?: string
          correct_answers?: number
          created_at?: string
          exam?: string
          id?: string
          incorrect_answers?: number
          percentage?: number
          question_results?: NonNullable<Json>
          score?: number
          session_id?: string
          subject_results?: NonNullable<Json>
          subjects?: string[]
          total_questions?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "jamb_cbt_attempts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      jamb_novel_chapters: {
        Row: {
          characters: string | null
          created_at: string
          id: string
          important_events: string | null
          key_lessons: string | null
          novel_id: string
          position: number
          revision_notes: string | null
          status: string
          summary: string | null
          themes: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          characters?: string | null
          created_at?: string
          id?: string
          important_events?: string | null
          key_lessons?: string | null
          novel_id: string
          position: number
          revision_notes?: string | null
          status?: string
          summary?: string | null
          themes?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          characters?: string | null
          created_at?: string
          id?: string
          important_events?: string | null
          key_lessons?: string | null
          novel_id?: string
          position?: number
          revision_notes?: string | null
          status?: string
          summary?: string | null
          themes?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "jamb_novel_chapters_novel_id_fkey"
            columns: ["novel_id"]
            isOneToOne: false
            referencedRelation: "jamb_novels"
            referencedColumns: ["id"]
          },
        ]
      }
      jamb_novel_questions: {
        Row: {
          body: string
          category: string
          chapter_id: string | null
          correct_option: string
          created_at: string
          difficulty: string
          explanation: string | null
          id: string
          novel_id: string
          option_a: string
          option_b: string
          option_c: string
          option_d: string
          position: number
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          category: string
          chapter_id?: string | null
          correct_option: string
          created_at?: string
          difficulty?: string
          explanation?: string | null
          id?: string
          novel_id: string
          option_a: string
          option_b: string
          option_c: string
          option_d: string
          position?: number
          status?: string
          updated_at?: string
        }
        Update: {
          body?: string
          category?: string
          chapter_id?: string | null
          correct_option?: string
          created_at?: string
          difficulty?: string
          explanation?: string | null
          id?: string
          novel_id?: string
          option_a?: string
          option_b?: string
          option_c?: string
          option_d?: string
          position?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "jamb_novel_questions_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "jamb_novel_chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jamb_novel_questions_novel_id_fkey"
            columns: ["novel_id"]
            isOneToOne: false
            referencedRelation: "jamb_novels"
            referencedColumns: ["id"]
          },
        ]
      }
      jamb_novel_quiz_attempts: {
        Row: {
          chapter_id: string | null
          chapter_title: string | null
          completed_at: string
          correct_answers: number
          created_at: string
          id: string
          incorrect_answers: number
          novel_id: string | null
          novel_title: string
          percentage: number
          question_results: NonNullable<Json>
          quiz_scope: string
          score: number
          session_id: string
          total_questions: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          chapter_id?: string | null
          chapter_title?: string | null
          completed_at?: string
          correct_answers: number
          created_at?: string
          id?: string
          incorrect_answers: number
          novel_id?: string | null
          novel_title: string
          percentage: number
          question_results: NonNullable<Json>
          quiz_scope: string
          score: number
          session_id: string
          total_questions: number
          user_id: string
        }
        Update: {
          chapter_id?: string | null
          chapter_title?: string | null
          completed_at?: string
          correct_answers?: number
          created_at?: string
          id?: string
          incorrect_answers?: number
          novel_id?: string | null
          novel_title?: string
          percentage?: number
          question_results?: NonNullable<Json>
          quiz_scope?: string
          score?: number
          session_id?: string
          total_questions?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "jamb_novel_quiz_attempts_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "jamb_novel_chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jamb_novel_quiz_attempts_novel_id_fkey"
            columns: ["novel_id"]
            isOneToOne: false
            referencedRelation: "jamb_novels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jamb_novel_quiz_attempts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      jamb_novels: {
        Row: {
          author: string | null
          characters_content: string | null
          cover_path: string | null
          created_at: string
          exam_applicability: string | null
          exam_year: number
          id: string
          overview: string | null
          slug: string
          status: string
          study_instructions: string | null
          themes_content: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author?: string | null
          characters_content?: string | null
          cover_path?: string | null
          created_at?: string
          exam_applicability?: string | null
          exam_year: number
          id?: string
          overview?: string | null
          slug: string
          status?: string
          study_instructions?: string | null
          themes_content?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          author?: string | null
          characters_content?: string | null
          cover_path?: string | null
          created_at?: string
          exam_applicability?: string | null
          exam_year?: number
          id?: string
          overview?: string | null
          slug?: string
          status?: string
          study_instructions?: string | null
          themes_content?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      listing_comments: {
        Row: {
          author_name: string
          body: string
          created_at: string
          hidden: boolean
          id: string
          is_lister: boolean
          listing_id: string
          parent_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          author_name?: string
          body: string
          created_at?: string
          hidden?: boolean
          id?: string
          is_lister?: boolean
          listing_id: string
          parent_id?: string | null
          user_id: string
        }
        Update: {
          author_name?: string
          body?: string
          created_at?: string
          hidden?: boolean
          id?: string
          is_lister?: boolean
          listing_id?: string
          parent_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_comments_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_comments_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "public_listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "listing_comments"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_refunds: {
        Row: {
          account_name: string
          account_number: string
          admin_notes: string | null
          amount: number
          bank: string
          created_at: string
          id: string
          listing_id: string | null
          listing_title: string
          listing_type: string
          original_fee: number
          original_payment_date: string | null
          original_payment_proof: string | null
          processed_at: string | null
          processed_by: string | null
          reference: string | null
          rejected_at: string | null
          rejection_reason: string | null
          status: string
          student_reason: string | null
          updated_at: string
          user_id: string
          user_note: string | null
        }
        ComputedFields: never
        Insert: {
          account_name: string
          account_number: string
          admin_notes?: string | null
          amount: number
          bank: string
          created_at?: string
          id?: string
          listing_id?: string | null
          listing_title: string
          listing_type: string
          original_fee: number
          original_payment_date?: string | null
          original_payment_proof?: string | null
          processed_at?: string | null
          processed_by?: string | null
          reference?: string | null
          rejected_at?: string | null
          rejection_reason?: string | null
          status?: string
          student_reason?: string | null
          updated_at?: string
          user_id: string
          user_note?: string | null
        }
        Update: {
          account_name?: string
          account_number?: string
          admin_notes?: string | null
          amount?: number
          bank?: string
          created_at?: string
          id?: string
          listing_id?: string | null
          listing_title?: string
          listing_type?: string
          original_fee?: number
          original_payment_date?: string | null
          original_payment_proof?: string | null
          processed_at?: string | null
          processed_by?: string | null
          reference?: string | null
          rejected_at?: string | null
          rejection_reason?: string | null
          status?: string
          student_reason?: string | null
          updated_at?: string
          user_id?: string
          user_note?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "listing_refunds_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_refunds_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "public_listings"
            referencedColumns: ["id"]
          },
        ]
      }
      listings: {
        Row: {
          activated_at: string | null
          alt_phone: string | null
          available: boolean
          created_at: string
          description: string | null
          duration: string | null
          expires_at: string | null
          gender_pref: string
          id: string
          images: string[]
          listing_fee: number
          location: string | null
          payment_approved_at: string | null
          payment_proof_path: string | null
          payment_reference: string | null
          payment_status: string
          payment_submitted_at: string | null
          payment_verified: boolean
          price: number
          refund_amount: number | null
          refund_by: string | null
          refund_date: string | null
          refund_eligibility_reason: string | null
          refund_initiated_at: string | null
          refund_notes: string | null
          refund_reference: string | null
          refund_status: string
          rejected_at: string | null
          rejected_by: string | null
          rejection_reason: string | null
          school: string
          status: string
          title: string
          type: string
          user_id: string
          whatsapp: string
        }
        ComputedFields: never
        Insert: {
          activated_at?: string | null
          alt_phone?: string | null
          available?: boolean
          created_at?: string
          description?: string | null
          duration?: string | null
          expires_at?: string | null
          gender_pref: string
          id?: string
          images?: string[]
          listing_fee?: number
          location?: string | null
          payment_approved_at?: string | null
          payment_proof_path?: string | null
          payment_reference?: string | null
          payment_status?: string
          payment_submitted_at?: string | null
          payment_verified?: boolean
          price: number
          refund_amount?: number | null
          refund_by?: string | null
          refund_date?: string | null
          refund_eligibility_reason?: string | null
          refund_initiated_at?: string | null
          refund_notes?: string | null
          refund_reference?: string | null
          refund_status?: string
          rejected_at?: string | null
          rejected_by?: string | null
          rejection_reason?: string | null
          school: string
          status?: string
          title: string
          type: string
          user_id: string
          whatsapp: string
        }
        Update: {
          activated_at?: string | null
          alt_phone?: string | null
          available?: boolean
          created_at?: string
          description?: string | null
          duration?: string | null
          expires_at?: string | null
          gender_pref?: string
          id?: string
          images?: string[]
          listing_fee?: number
          location?: string | null
          payment_approved_at?: string | null
          payment_proof_path?: string | null
          payment_reference?: string | null
          payment_status?: string
          payment_submitted_at?: string | null
          payment_verified?: boolean
          price?: number
          refund_amount?: number | null
          refund_by?: string | null
          refund_date?: string | null
          refund_eligibility_reason?: string | null
          refund_initiated_at?: string | null
          refund_notes?: string | null
          refund_reference?: string | null
          refund_status?: string
          rejected_at?: string | null
          rejected_by?: string | null
          rejection_reason?: string | null
          school?: string
          status?: string
          title?: string
          type?: string
          user_id?: string
          whatsapp?: string
        }
        Relationships: []
      }
      materials: {
        Row: {
          category: string
          created_at: string
          description: string
          downloads: number
          file_path: string
          id: string
          price: number
          rejected_at: string | null
          rejected_by: string | null
          rejection_reason: string | null
          school: string
          status: string
          title: string
          updated_at: string
          uploader_name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          description?: string
          downloads?: number
          file_path: string
          id?: string
          price: number
          rejected_at?: string | null
          rejected_by?: string | null
          rejection_reason?: string | null
          school: string
          status?: string
          title: string
          updated_at?: string
          uploader_name: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          downloads?: number
          file_path?: string
          id?: string
          price?: number
          rejected_at?: string | null
          rejected_by?: string | null
          rejection_reason?: string | null
          school?: string
          status?: string
          title?: string
          updated_at?: string
          uploader_name?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          link: string | null
          read_at: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read_at?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read_at?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      page_visits: {
        Row: {
          created_at: string
          device: string | null
          id: string
          path: string
          referrer: string | null
          user_agent: string | null
          user_id: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device?: string | null
          id?: string
          path: string
          referrer?: string | null
          user_agent?: string | null
          user_id?: string | null
          visitor_id: string
        }
        Update: {
          created_at?: string
          device?: string | null
          id?: string
          path?: string
          referrer?: string | null
          user_agent?: string | null
          user_id?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      past_questions: {
        Row: {
          course: string
          created_at: string
          downloads: number
          file_path: string
          id: string
          price: number
          rejected_at: string | null
          rejected_by: string | null
          rejected_reason: string | null
          school: string
          status: string
          uploader_name: string
          user_id: string
          year: string
        }
        ComputedFields: never
        Insert: {
          course: string
          created_at?: string
          downloads?: number
          file_path: string
          id?: string
          price: number
          rejected_at?: string | null
          rejected_by?: string | null
          rejected_reason?: string | null
          school: string
          status?: string
          uploader_name: string
          user_id: string
          year: string
        }
        Update: {
          course?: string
          created_at?: string
          downloads?: number
          file_path?: string
          id?: string
          price?: number
          rejected_at?: string | null
          rejected_by?: string | null
          rejected_reason?: string | null
          school?: string
          status?: string
          uploader_name?: string
          user_id?: string
          year?: string
        }
        Relationships: []
      }
      payment_audit_events: {
        Row: {
          actor: string | null
          created_at: string
          details: NonNullable<Json>
          event: string
          id: string
          payment_id: string
          payment_kind: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actor?: string | null
          created_at?: string
          details?: NonNullable<Json>
          event: string
          id?: string
          payment_id: string
          payment_kind: string
          user_id: string
        }
        Update: {
          actor?: string | null
          created_at?: string
          details?: NonNullable<Json>
          event?: string
          id?: string
          payment_id?: string
          payment_kind?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          id: string
          name: string
          phone: string | null
          school: string | null
          suspended: boolean
          suspended_at: string | null
          suspended_until: string | null
          suspension_ended_at: string | null
          suspension_reason: string | null
          suspension_revoked_at: string | null
          theme: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id: string
          name: string
          phone?: string | null
          school?: string | null
          suspended?: boolean
          suspended_at?: string | null
          suspended_until?: string | null
          suspension_ended_at?: string | null
          suspension_reason?: string | null
          suspension_revoked_at?: string | null
          theme?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          name?: string
          phone?: string | null
          school?: string | null
          suspended?: boolean
          suspended_at?: string | null
          suspended_until?: string | null
          suspension_ended_at?: string | null
          suspension_reason?: string | null
          suspension_revoked_at?: string | null
          theme?: string
        }
        Relationships: []
      }
      purchase_refunds: {
        Row: {
          account_name: string
          account_number: string
          admin_notes: string | null
          amount: number
          bank: string
          created_at: string
          exam_order_id: string | null
          id: string
          is_duplicate: boolean
          item_title: string
          item_type: string
          original_amount: number
          payment_date: string | null
          processed_at: string | null
          processed_by: string | null
          purchase_id: string | null
          reason: string | null
          receipt_date: string | null
          reference: string | null
          seller_name: string
          status: string
          student_reason: string | null
          updated_at: string
          user_id: string
          user_note: string | null
        }
        ComputedFields: never
        Insert: {
          account_name: string
          account_number: string
          admin_notes?: string | null
          amount: number
          bank: string
          created_at?: string
          exam_order_id?: string | null
          id?: string
          is_duplicate?: boolean
          item_title: string
          item_type: string
          original_amount: number
          payment_date?: string | null
          processed_at?: string | null
          processed_by?: string | null
          purchase_id?: string | null
          reason?: string | null
          receipt_date?: string | null
          reference?: string | null
          seller_name?: string
          status?: string
          student_reason?: string | null
          updated_at?: string
          user_id: string
          user_note?: string | null
        }
        Update: {
          account_name?: string
          account_number?: string
          admin_notes?: string | null
          amount?: number
          bank?: string
          created_at?: string
          exam_order_id?: string | null
          id?: string
          is_duplicate?: boolean
          item_title?: string
          item_type?: string
          original_amount?: number
          payment_date?: string | null
          processed_at?: string | null
          processed_by?: string | null
          purchase_id?: string | null
          reason?: string | null
          receipt_date?: string | null
          reference?: string | null
          seller_name?: string
          status?: string
          student_reason?: string | null
          updated_at?: string
          user_id?: string
          user_note?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "purchase_refunds_exam_order_id_fkey"
            columns: ["exam_order_id"]
            isOneToOne: false
            referencedRelation: "exam_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_refunds_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "purchases"
            referencedColumns: ["id"]
          },
        ]
      }
      purchases: {
        Row: {
          access_revoked: boolean
          approved_at: string | null
          buyer_email: string
          buyer_name: string
          buyer_phone: string
          created_at: string
          download_token: string | null
          id: string
          is_duplicate: boolean
          item_type: string
          material_id: string | null
          next_action: string | null
          payment_reference: string | null
          payment_verified: boolean
          pq_course: string
          pq_id: string | null
          pq_school: string
          pq_year: string
          price: number
          proof_path: string
          receipt_submitted_at: string | null
          refund_date: string | null
          refund_eligibility_reason: string | null
          refund_reason: string | null
          refund_status: string
          rejected_reason: string | null
          rejection_category: string | null
          rejection_explanation: string | null
          status: string
          uploader_name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          access_revoked?: boolean
          approved_at?: string | null
          buyer_email: string
          buyer_name: string
          buyer_phone: string
          created_at?: string
          download_token?: string | null
          id?: string
          is_duplicate?: boolean
          item_type?: string
          material_id?: string | null
          next_action?: string | null
          payment_reference?: string | null
          payment_verified?: boolean
          pq_course: string
          pq_id?: string | null
          pq_school: string
          pq_year: string
          price: number
          proof_path: string
          receipt_submitted_at?: string | null
          refund_date?: string | null
          refund_eligibility_reason?: string | null
          refund_reason?: string | null
          refund_status?: string
          rejected_reason?: string | null
          rejection_category?: string | null
          rejection_explanation?: string | null
          status?: string
          uploader_name: string
          user_id: string
        }
        Update: {
          access_revoked?: boolean
          approved_at?: string | null
          buyer_email?: string
          buyer_name?: string
          buyer_phone?: string
          created_at?: string
          download_token?: string | null
          id?: string
          is_duplicate?: boolean
          item_type?: string
          material_id?: string | null
          next_action?: string | null
          payment_reference?: string | null
          payment_verified?: boolean
          pq_course?: string
          pq_id?: string | null
          pq_school?: string
          pq_year?: string
          price?: number
          proof_path?: string
          receipt_submitted_at?: string | null
          refund_date?: string | null
          refund_eligibility_reason?: string | null
          refund_reason?: string | null
          refund_status?: string
          rejected_reason?: string | null
          rejection_category?: string | null
          rejection_explanation?: string | null
          status?: string
          uploader_name?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchases_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchases_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "public_materials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchases_pq_id_fkey"
            columns: ["pq_id"]
            isOneToOne: false
            referencedRelation: "past_questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchases_pq_id_fkey"
            columns: ["pq_id"]
            isOneToOne: false
            referencedRelation: "public_past_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      question_collections: {
        Row: {
          created_at: string
          created_by: string | null
          created_by_name: string | null
          exam_type: string
          exam_year: number
          id: string
          status: string
          subject: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          created_by_name?: string | null
          exam_type: string
          exam_year: number
          id?: string
          status?: string
          subject: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          created_by_name?: string | null
          exam_type?: string
          exam_year?: number
          id?: string
          status?: string
          subject?: string
        }
        Relationships: []
      }
      question_references: {
        Row: {
          collection_id: string
          content: string
          created_at: string
          id: string
          image_path: string | null
          kind: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          collection_id: string
          content: string
          created_at?: string
          id?: string
          image_path?: string | null
          kind?: string
          title: string
          updated_at?: string
        }
        Update: {
          collection_id?: string
          content?: string
          created_at?: string
          id?: string
          image_path?: string | null
          kind?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "question_references_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "question_collections"
            referencedColumns: ["id"]
          },
        ]
      }
      questions: {
        Row: {
          body: string
          collection_id: string
          correct_option: string | null
          created_at: string
          explanation: string | null
          id: string
          option_a: string | null
          option_b: string | null
          option_c: string | null
          option_d: string | null
          option_e: string | null
          position: number
          question_type: string
          reference_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          collection_id: string
          correct_option?: string | null
          created_at?: string
          explanation?: string | null
          id?: string
          option_a?: string | null
          option_b?: string | null
          option_c?: string | null
          option_d?: string | null
          option_e?: string | null
          position?: number
          question_type?: string
          reference_id?: string | null
          updated_at?: string
        }
        Update: {
          body?: string
          collection_id?: string
          correct_option?: string | null
          created_at?: string
          explanation?: string | null
          id?: string
          option_a?: string | null
          option_b?: string | null
          option_c?: string | null
          option_d?: string | null
          option_e?: string | null
          position?: number
          question_type?: string
          reference_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "questions_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "question_collections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "questions_reference_id_fkey"
            columns: ["reference_id"]
            isOneToOne: false
            referencedRelation: "question_references"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          admin_notes: string[]
          created_at: string
          description: string
          id: string
          reason: string
          related_content: Json | null
          reported_user: Json | null
          reporter_email: string
          reporter_id: string
          reporter_name: string
          reporter_phone: string
          status: string
          target_id: string
          target_name: string
          type: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string[]
          created_at?: string
          description: string
          id?: string
          reason: string
          related_content?: Json | null
          reported_user?: Json | null
          reporter_email: string
          reporter_id: string
          reporter_name: string
          reporter_phone: string
          status?: string
          target_id: string
          target_name: string
          type: string
        }
        Update: {
          admin_notes?: string[]
          created_at?: string
          description?: string
          id?: string
          reason?: string
          related_content?: Json | null
          reported_user?: Json | null
          reporter_email?: string
          reporter_id?: string
          reporter_name?: string
          reporter_phone?: string
          status?: string
          target_id?: string
          target_name?: string
          type?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          comment: string
          created_at: string
          id: string
          item_id: string
          item_type: string
          rating: number
          status: string
          user_id: string
          user_name: string
        }
        ComputedFields: never
        Insert: {
          comment?: string
          created_at?: string
          id?: string
          item_id: string
          item_type: string
          rating: number
          status?: string
          user_id: string
          user_name: string
        }
        Update: {
          comment?: string
          created_at?: string
          id?: string
          item_id?: string
          item_type?: string
          rating?: number
          status?: string
          user_id?: string
          user_name?: string
        }
        Relationships: []
      }
      support_tickets: {
        Row: {
          admin_reply: string | null
          assigned_admin_id: string | null
          assigned_admin_name: string | null
          category: string
          created_at: string
          id: string
          last_activity_at: string | null
          last_replied_by_name: string | null
          last_updated_by_name: string | null
          message: string
          replied_at: string | null
          status: string
          subject: string
          updated_at: string
          user_email: string
          user_id: string
          user_name: string
        }
        ComputedFields: never
        Insert: {
          admin_reply?: string | null
          assigned_admin_id?: string | null
          assigned_admin_name?: string | null
          category: string
          created_at?: string
          id?: string
          last_activity_at?: string | null
          last_replied_by_name?: string | null
          last_updated_by_name?: string | null
          message: string
          replied_at?: string | null
          status?: string
          subject: string
          updated_at?: string
          user_email: string
          user_id: string
          user_name: string
        }
        Update: {
          admin_reply?: string | null
          assigned_admin_id?: string | null
          assigned_admin_name?: string | null
          category?: string
          created_at?: string
          id?: string
          last_activity_at?: string | null
          last_replied_by_name?: string | null
          last_updated_by_name?: string | null
          message?: string
          replied_at?: string | null
          status?: string
          subject?: string
          updated_at?: string
          user_email?: string
          user_id?: string
          user_name?: string
        }
        Relationships: []
      }
      transactions: {
        Row: {
          amount: number
          created_at: string
          id: string
          item: string
          refund_amount: number
          refund_reference: string | null
          refunded_at: string | null
          status: string
          txn_ref: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          item: string
          refund_amount?: number
          refund_reference?: string | null
          refunded_at?: string | null
          status?: string
          txn_ref: string
          type: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          item?: string
          refund_amount?: number
          refund_reference?: string | null
          refunded_at?: string | null
          status?: string
          txn_ref?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      withdrawals: {
        Row: {
          account_name: string
          account_number: string
          admin_note: string | null
          amount: number
          bank: string
          created_at: string
          id: string
          paid_at: string | null
          paid_by: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_name: string
          account_number: string
          admin_note?: string | null
          amount: number
          bank: string
          created_at?: string
          id?: string
          paid_at?: string | null
          paid_by?: string | null
          status?: string
          user_id: string
        }
        Update: {
          account_name?: string
          account_number?: string
          admin_note?: string | null
          amount?: number
          bank?: string
          created_at?: string
          id?: string
          paid_at?: string | null
          paid_by?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      public_listings: {
        Row: {
          available: boolean | null
          created_at: string | null
          description: string | null
          duration: string | null
          expires_at: string | null
          gender_pref: string | null
          id: string | null
          images: string[] | null
          location: string | null
          price: number | null
          school: string | null
          status: string | null
          title: string | null
          type: string | null
        }
        ComputedFields: never
        Insert: {
          available?: boolean | null
          created_at?: string | null
          description?: string | null
          duration?: string | null
          expires_at?: string | null
          gender_pref?: string | null
          id?: string | null
          images?: string[] | null
          location?: string | null
          price?: number | null
          school?: string | null
          status?: string | null
          title?: string | null
          type?: string | null
        }
        Update: {
          available?: boolean | null
          created_at?: string | null
          description?: string | null
          duration?: string | null
          expires_at?: string | null
          gender_pref?: string | null
          id?: string | null
          images?: string[] | null
          location?: string | null
          price?: number | null
          school?: string | null
          status?: string | null
          title?: string | null
          type?: string | null
        }
        Relationships: []
      }
      public_materials: {
        Row: {
          category: string | null
          created_at: string | null
          description: string | null
          downloads: number | null
          id: string | null
          price: number | null
          school: string | null
          status: string | null
          title: string | null
          uploader_name: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          downloads?: number | null
          id?: string | null
          price?: number | null
          school?: string | null
          status?: string | null
          title?: string | null
          uploader_name?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          downloads?: number | null
          id?: string | null
          price?: number | null
          school?: string | null
          status?: string | null
          title?: string | null
          uploader_name?: string | null
        }
        Relationships: []
      }
      public_past_questions: {
        Row: {
          course: string | null
          created_at: string | null
          downloads: number | null
          id: string | null
          price: number | null
          school: string | null
          status: string | null
          uploader_name: string | null
          year: string | null
        }
        ComputedFields: never
        Insert: {
          course?: string | null
          created_at?: string | null
          downloads?: number | null
          id?: string | null
          price?: number | null
          school?: string | null
          status?: string | null
          uploader_name?: string | null
          year?: string | null
        }
        Update: {
          course?: string | null
          created_at?: string | null
          downloads?: number | null
          id?: string | null
          price?: number | null
          school?: string | null
          status?: string | null
          uploader_name?: string | null
          year?: string | null
        }
        Relationships: []
      }
      public_reviews: {
        Row: {
          comment: string | null
          created_at: string | null
          id: string | null
          item_id: string | null
          item_type: string | null
          rating: number | null
          status: string | null
          user_name: string | null
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string | null
          id?: string | null
          item_id?: string | null
          item_type?: string | null
          rating?: number | null
          status?: string | null
          user_name?: string | null
        }
        Update: {
          comment?: string | null
          created_at?: string | null
          id?: string | null
          item_id?: string | null
          item_type?: string | null
          rating?: number | null
          status?: string | null
          user_name?: string | null
        }
        Relationships: []
      }
      public_store_products: {
        Row: {
          category: string | null
          created_at: string | null
          description: string | null
          duration_months: number | null
          id: string | null
          kind: string | null
          name: string | null
          price: number | null
          session: string | null
          sort_order: number | null
          store_exam: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          duration_months?: number | null
          id?: string | null
          kind?: string | null
          name?: string | null
          price?: number | null
          session?: string | null
          sort_order?: number | null
          store_exam?: string | null
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          description?: string | null
          duration_months?: number | null
          id?: string | null
          kind?: string | null
          name?: string | null
          price?: number | null
          session?: string | null
          sort_order?: number | null
          store_exam?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      admin_authorise_payment_refund: {
        Args: {
          _confirmed: boolean
          _id: string
          _kind: string
          _reason: string
        }
        Returns: undefined
      }
      admin_confirm_exam_payment: {
        Args: { _order_id: string }
        Returns: undefined
      }
      admin_deliver_exam_order: {
        Args: { _order_id: string }
        Returns: undefined
      }
      admin_flag_purchase_refund: {
        Args: { _purchase_id: string; _reason: string }
        Returns: undefined
      }
      admin_reject_exam_payment: {
        Args: { _order_id: string; _reason: string }
        Returns: undefined
      }
      admin_reject_purchase: {
        Args: {
          _category: string
          _duplicate: boolean
          _payment_received: boolean
          _purchase_id: string
          _reason: string
        }
        Returns: undefined
      }
      admin_reject_purchase_v2: {
        Args: {
          _category: string
          _confirm_both?: boolean
          _duplicate: boolean
          _explanation: string
          _next_action: string
          _payment_received: boolean
          _purchase_id: string
        }
        Returns: undefined
      }
      admin_update_listing_refund: {
        Args: {
          _notes: string
          _reference: string
          _refund_id: string
          _status: string
        }
        Returns: undefined
      }
      admin_update_payment_refund: {
        Args: {
          _kind: string
          _notes: string
          _reference: string
          _refund_id: string
          _status: string
          _transfer_confirmed?: boolean
        }
        Returns: undefined
      }
      admin_update_purchase_refund: {
        Args: {
          _notes: string
          _reference: string
          _refund_id: string
          _status: string
        }
        Returns: undefined
      }
      correct_payment_receipt: {
        Args: {
          _id: string
          _kind: string
          _receipt_path: string
          _reference: string
        }
        Returns: undefined
      }
      create_exam_order: {
        Args: { _product_id: string }
        Returns: {
          amount: number
          category: string | null
          confirmed_at: string | null
          confirmed_by: string | null
          created_at: string
          delivered_at: string | null
          delivered_by: string | null
          delivery_status: string
          id: string
          order_code: string
          payment_reference: string | null
          payment_status: string
          product_id: string | null
          product_kind: string
          product_name: string
          receipt_path: string | null
          receipt_uploaded_at: string | null
          refund_eligibility_reason: string | null
          refund_status: string
          rejected_at: string | null
          rejected_by: string | null
          rejection_reason: string | null
          session: string | null
          student_email: string
          student_name: string
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "exam_orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      expire_suspensions: { Args: Record<PropertyKey, never>; Returns: number }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_super_admin: { Args: { _user_id: string }; Returns: boolean }
      is_suspended: { Args: { _user_id: string }; Returns: boolean }
      jamb_pdf_ready: { Args: { _product_id: string }; Returns: boolean }
      log_admin_activity: {
        Args: {
          _action: string
          _actor: string
          _details?: Json
          _new: string
          _prev: string
          _ref: string
          _section: string
        }
        Returns: undefined
      }
      payment_verified_for: {
        Args: { _id: string; _kind: string }
        Returns: boolean
      }
      purchase_transaction_status: {
        Args: { _purchase_status: string }
        Returns: string
      }
      record_last_actions: {
        Args: { _refs: string[] }
        Returns: {
          action: string
          actor_username: string
          created_at: string
          new_status: string
          record_ref: string
        }[]
      }
      request_listing_refund: {
        Args: {
          _account_name: string
          _account_number: string
          _bank: string
          _listing_id: string
          _note: string
        }
        Returns: string
      }
      request_payment_refund: {
        Args: {
          _account_name: string
          _account_number: string
          _bank: string
          _id: string
          _kind: string
          _note: string
          _reason: string
        }
        Returns: string
      }
      request_purchase_refund: {
        Args: {
          _account_name: string
          _account_number: string
          _bank: string
          _note: string
          _purchase_id: string
        }
        Returns: string
      }
      request_withdrawal: {
        Args: {
          _account_name: string
          _account_number: string
          _amount: number
          _bank: string
        }
        Returns: {
          account_name: string
          account_number: string
          admin_note: string | null
          amount: number
          bank: string
          created_at: string
          id: string
          paid_at: string | null
          paid_by: string | null
          status: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "withdrawals"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      resubmit_listing: { Args: { _listing_id: string }; Returns: undefined }
      store_has_cbt_access: { Args: { _exam: string }; Returns: boolean }
      store_ready_products: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      submit_exam_receipt: {
        Args: { _order_id: string; _receipt_path: string; _reference: string }
        Returns: undefined
      }
      super_set_admin_status: {
        Args: { _status: string; _user_id: string }
        Returns: undefined
      }
      wallet_summary: {
        Args: Record<PropertyKey, never>
        Returns: {
          available_balance: number
          pending_withdrawals: number
          total_earnings: number
          total_withdrawn: number
        }[]
      }
      wallet_summary_for: {
        Args: { _target_user_id: string }
        Returns: {
          available_balance: number
          pending_withdrawals: number
          total_earnings: number
          total_withdrawn: number
        }[]
      }
      withdrawal_transaction_status: {
        Args: { _withdrawal_status: string }
        Returns: string
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
