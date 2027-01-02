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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      albums: {
        Row: {
          cover_storage_path: string | null
          cover_url: string
          created_at: string
          description_bn: string | null
          description_en: string
          description_hi: string
          id: string
          is_public: boolean
          name_bn: string | null
          name_en: string
          name_hi: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          cover_storage_path?: string | null
          cover_url?: string
          created_at?: string
          description_bn?: string | null
          description_en?: string
          description_hi?: string
          id?: string
          is_public?: boolean
          name_bn?: string | null
          name_en: string
          name_hi?: string
          sort_order?: number
        }
        Update: {
          cover_storage_path?: string | null
          cover_url?: string
          created_at?: string
          description_bn?: string | null
          description_en?: string
          description_hi?: string
          id?: string
          is_public?: boolean
          name_bn?: string | null
          name_en?: string
          name_hi?: string
          sort_order?: number
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          data: NonNullable<Json>
          id: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          data?: NonNullable<Json>
          id?: number
          updated_at?: string
        }
        Update: {
          data?: NonNullable<Json>
          id?: number
          updated_at?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          id: string
          name_bn: string | null
          name_en: string
          name_hi: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name_bn?: string | null
          name_en: string
          name_hi?: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          name_bn?: string | null
          name_en?: string
          name_hi?: string
          sort_order?: number
        }
        Relationships: []
      }
      daily_quotes: {
        Row: {
          quote_date: string
          quote_id: string
        }
        ComputedFields: never
        Insert: {
          quote_date: string
          quote_id: string
        }
        Update: {
          quote_date?: string
          quote_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_quotes_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      favorites: {
        Row: {
          created_at: string
          quote_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          quote_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          quote_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorites_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      photo_quotes: {
        Row: {
          category_id: string | null
          created_at: string
          id: string
          language: string
          publish_at: string | null
          quote_date: string
          storage_path: string | null
          title: string
          url: string
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          created_at?: string
          id?: string
          language?: string
          publish_at?: string | null
          quote_date?: string
          storage_path?: string | null
          title?: string
          url: string
        }
        Update: {
          category_id?: string | null
          created_at?: string
          id?: string
          language?: string
          publish_at?: string | null
          quote_date?: string
          storage_path?: string | null
          title?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "photo_quotes_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      photos: {
        Row: {
          album_id: string | null
          caption_bn: string
          caption_en: string
          caption_hi: string
          created_at: string
          description_bn: string
          description_en: string
          description_hi: string
          id: string
          sort_order: number
          storage_path: string | null
          url: string
          use_for_posters: boolean
        }
        ComputedFields: never
        Insert: {
          album_id?: string | null
          caption_bn?: string
          caption_en?: string
          caption_hi?: string
          created_at?: string
          description_bn?: string
          description_en?: string
          description_hi?: string
          id?: string
          sort_order?: number
          storage_path?: string | null
          url: string
          use_for_posters?: boolean
        }
        Update: {
          album_id?: string | null
          caption_bn?: string
          caption_en?: string
          caption_hi?: string
          created_at?: string
          description_bn?: string
          description_en?: string
          description_hi?: string
          id?: string
          sort_order?: number
          storage_path?: string | null
          url?: string
          use_for_posters?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "photos_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "albums"
            referencedColumns: ["id"]
          },
        ]
      }
      post_comments: {
        Row: {
          author_name: string
          body: string
          content_id: string
          content_type: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          author_name?: string
          body: string
          content_id: string
          content_type: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Update: {
          author_name?: string
          body?: string
          content_id?: string
          content_type?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      post_likes: {
        Row: {
          content_id: string
          content_type: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content_id: string
          content_type: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Update: {
          content_id?: string
          content_type?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      poster_templates: {
        Row: {
          config: NonNullable<Json>
          created_at: string
          id: string
          is_active: boolean
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          config?: NonNullable<Json>
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          sort_order?: number
        }
        Update: {
          config?: NonNullable<Json>
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      posts: {
        Row: {
          content_bn: string
          content_en: string
          content_hi: string
          created_at: string
          id: string
          media_url: string
          post_type: string
          published_at: string | null
          status: string
          storage_path: string | null
          title_bn: string
          title_en: string
          title_hi: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content_bn?: string
          content_en?: string
          content_hi?: string
          created_at?: string
          id?: string
          media_url?: string
          post_type: string
          published_at?: string | null
          status?: string
          storage_path?: string | null
          title_bn?: string
          title_en?: string
          title_hi?: string
          updated_at?: string
        }
        Update: {
          content_bn?: string
          content_en?: string
          content_hi?: string
          created_at?: string
          id?: string
          media_url?: string
          post_type?: string
          published_at?: string | null
          status?: string
          storage_path?: string | null
          title_bn?: string
          title_en?: string
          title_hi?: string
          updated_at?: string
        }
        Relationships: []
      }
      quotes: {
        Row: {
          category_id: string | null
          created_at: string
          id: string
          is_featured: boolean
          is_published: boolean
          source: string
          text_bn: string | null
          text_en: string
          text_hi: string
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          created_at?: string
          id?: string
          is_featured?: boolean
          is_published?: boolean
          source?: string
          text_bn?: string | null
          text_en?: string
          text_hi?: string
        }
        Update: {
          category_id?: string | null
          created_at?: string
          id?: string
          is_featured?: boolean
          is_published?: boolean
          source?: string
          text_bn?: string | null
          text_en?: string
          text_hi?: string
        }
        Relationships: [
          {
            foreignKeyName: "quotes_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      videos: {
        Row: {
          album_id: string | null
          category: string
          category_bn: string | null
          category_en: string | null
          category_hi: string | null
          created_at: string
          description_bn: string | null
          description_en: string
          description_hi: string
          id: string
          publish_at: string | null
          sort_order: number
          storage_path: string | null
          thumbnail_url: string
          title_bn: string | null
          title_en: string
          title_hi: string
          video_url: string
          youtube_url: string
        }
        ComputedFields: never
        Insert: {
          album_id?: string | null
          category?: string
          category_bn?: string | null
          category_en?: string | null
          category_hi?: string | null
          created_at?: string
          description_bn?: string | null
          description_en?: string
          description_hi?: string
          id?: string
          publish_at?: string | null
          sort_order?: number
          storage_path?: string | null
          thumbnail_url?: string
          title_bn?: string | null
          title_en: string
          title_hi?: string
          video_url?: string
          youtube_url?: string
        }
        Update: {
          album_id?: string | null
          category?: string
          category_bn?: string | null
          category_en?: string | null
          category_hi?: string | null
          created_at?: string
          description_bn?: string | null
          description_en?: string
          description_hi?: string
          id?: string
          publish_at?: string | null
          sort_order?: number
          storage_path?: string | null
          thumbnail_url?: string
          title_bn?: string | null
          title_en?: string
          title_hi?: string
          video_url?: string
          youtube_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "videos_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "albums"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      delete_post_comment: { Args: { p_comment_id: string }; Returns: boolean }
      get_post_like_count: {
        Args: { p_content_id: string; p_content_type: string }
        Returns: number
      }
      has_post_liked: {
        Args: { p_content_id: string; p_content_type: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      toggle_post_like: {
        Args: { p_content_id: string; p_content_type: string }
        Returns: boolean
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
