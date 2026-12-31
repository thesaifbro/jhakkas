export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      categories: {
        Row: {
          created_at: string;
          featured: boolean;
          id: string;
          name: string;
          slug: string;
          sort_order: number;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          featured?: boolean;
          id?: string;
          name: string;
          slug: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          featured?: boolean;
          id?: string;
          name?: string;
          slug?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      chat_messages: {
        Row: {
          created_at: string;
          id: string;
          message: string;
          sender_role: string;
          sender_user_id: string;
          session_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          message: string;
          sender_role: string;
          sender_user_id: string;
          session_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          message?: string;
          sender_role?: string;
          sender_user_id?: string;
          session_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "chat_messages_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "chat_sessions";
            referencedColumns: ["id"];
          },
        ];
      };
      chat_sessions: {
        Row: {
          closed_at: string | null;
          created_at: string;
          customer_name: string | null;
          id: string;
          last_message_at: string;
          status: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          closed_at?: string | null;
          created_at?: string;
          customer_name?: string | null;
          id?: string;
          last_message_at?: string;
          status?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          closed_at?: string | null;
          created_at?: string;
          customer_name?: string | null;
          id?: string;
          last_message_at?: string;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      coupons: {
        Row: {
          active: boolean;
          code: string;
          created_at: string;
          discount_type: string;
          discount_value: number;
          expires_at: string | null;
          id: string;
          min_order_amount: number;
          times_used: number;
          updated_at: string;
          usage_limit: number | null;
        };
        Insert: {
          active?: boolean;
          code: string;
          created_at?: string;
          discount_type?: string;
          discount_value?: number;
          expires_at?: string | null;
          id?: string;
          min_order_amount?: number;
          times_used?: number;
          updated_at?: string;
          usage_limit?: number | null;
        };
        Update: {
          active?: boolean;
          code?: string;
          created_at?: string;
          discount_type?: string;
          discount_value?: number;
          expires_at?: string | null;
          id?: string;
          min_order_amount?: number;
          times_used?: number;
          updated_at?: string;
          usage_limit?: number | null;
        };
        Relationships: [];
      };
      email_send_log: {
        Row: {
          created_at: string;
          error_message: string | null;
          id: string;
          message_id: string | null;
          metadata: Json | null;
          recipient_email: string;
          status: string;
          template_name: string;
        };
        Insert: {
          created_at?: string;
          error_message?: string | null;
          id?: string;
          message_id?: string | null;
          metadata?: Json | null;
          recipient_email: string;
          status: string;
          template_name: string;
        };
        Update: {
          created_at?: string;
          error_message?: string | null;
          id?: string;
          message_id?: string | null;
          metadata?: Json | null;
          recipient_email?: string;
          status?: string;
          template_name?: string;
        };
        Relationships: [];
      };
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number;
          batch_size: number;
          id: number;
          retry_after_until: string | null;
          send_delay_ms: number;
          transactional_email_ttl_minutes: number;
          updated_at: string;
        };
        Insert: {
          auth_email_ttl_minutes?: number;
          batch_size?: number;
          id?: number;
          retry_after_until?: string | null;
          send_delay_ms?: number;
          transactional_email_ttl_minutes?: number;
          updated_at?: string;
        };
        Update: {
          auth_email_ttl_minutes?: number;
          batch_size?: number;
          id?: number;
          retry_after_until?: string | null;
          send_delay_ms?: number;
          transactional_email_ttl_minutes?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      email_unsubscribe_tokens: {
        Row: {
          created_at: string;
          email: string;
          id: string;
          token: string;
          used_at: string | null;
        };
        Insert: {
          created_at?: string;
          email: string;
          id?: string;
          token: string;
          used_at?: string | null;
        };
        Update: {
          created_at?: string;
          email?: string;
          id?: string;
          token?: string;
          used_at?: string | null;
        };
        Relationships: [];
      };
      flash_sale_products: {
        Row: {
          created_at: string;
          flash_sale_id: string;
          id: string;
          product_id: string;
          sale_price: number;
        };
        Insert: {
          created_at?: string;
          flash_sale_id: string;
          id?: string;
          product_id: string;
          sale_price: number;
        };
        Update: {
          created_at?: string;
          flash_sale_id?: string;
          id?: string;
          product_id?: string;
          sale_price?: number;
        };
        Relationships: [
          {
            foreignKeyName: "flash_sale_products_flash_sale_id_fkey";
            columns: ["flash_sale_id"];
            isOneToOne: false;
            referencedRelation: "flash_sales";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "flash_sale_products_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      flash_sales: {
        Row: {
          active: boolean;
          banner_text: string | null;
          created_at: string;
          description: string | null;
          ends_at: string;
          id: string;
          name: string;
          show_global_banner: boolean;
          starts_at: string;
          updated_at: string;
        };
        Insert: {
          active?: boolean;
          banner_text?: string | null;
          created_at?: string;
          description?: string | null;
          ends_at: string;
          id?: string;
          name: string;
          show_global_banner?: boolean;
          starts_at: string;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          banner_text?: string | null;
          created_at?: string;
          description?: string | null;
          ends_at?: string;
          id?: string;
          name?: string;
          show_global_banner?: boolean;
          starts_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
          created_at: string;
          id: string;
          link: string | null;
          message: string;
          metadata: Json | null;
          read: boolean;
          title: string;
          type: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          link?: string | null;
          message: string;
          metadata?: Json | null;
          read?: boolean;
          title: string;
          type: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          link?: string | null;
          message?: string;
          metadata?: Json | null;
          read?: boolean;
          title?: string;
          type?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      orders: {
        Row: {
          coupon_code: string | null;
          created_at: string;
          customer_email: string | null;
          customer_name: string;
          customer_phone: string;
          discount_amount: number;
          id: string;
          items: Json;
          notes: string | null;
          payment_method: string;
          shipping_address: string;
          shipping_fee: number;
          status: string;
          subtotal: number;
          total: number;
          updated_at: string;
          user_id: string | null;
        };
        Insert: {
          coupon_code?: string | null;
          created_at?: string;
          customer_email?: string | null;
          customer_name: string;
          customer_phone: string;
          discount_amount?: number;
          id?: string;
          items?: Json;
          notes?: string | null;
          payment_method?: string;
          shipping_address: string;
          shipping_fee?: number;
          status?: string;
          subtotal?: number;
          total?: number;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          coupon_code?: string | null;
          created_at?: string;
          customer_email?: string | null;
          customer_name?: string;
          customer_phone?: string;
          discount_amount?: number;
          id?: string;
          items?: Json;
          notes?: string | null;
          payment_method?: string;
          shipping_address?: string;
          shipping_fee?: number;
          status?: string;
          subtotal?: number;
          total?: number;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [];
      };
      product_reviews: {
        Row: {
          approved: boolean;
          comment: string;
          created_at: string;
          customer_name: string;
          id: string;
          product_id: string;
          rating: number;
          title: string | null;
          updated_at: string;
          user_id: string | null;
        };
        Insert: {
          approved?: boolean;
          comment: string;
          created_at?: string;
          customer_name: string;
          id?: string;
          product_id: string;
          rating: number;
          title?: string | null;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          approved?: boolean;
          comment?: string;
          created_at?: string;
          customer_name?: string;
          id?: string;
          product_id?: string;
          rating?: number;
          title?: string | null;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "product_reviews_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      products: {
        Row: {
          badge: string | null;
          category: string;
          colors: string[];
          created_at: string;
          description: string;
          details: string;
          featured: boolean;
          id: string;
          image_url: string | null;
          images: string[];
          in_stock: boolean;
          meta_catalog_enabled: boolean;
          meta_catalog_set: string;
          name: string;
          original_price: number | null;
          price: number;
          size_stock: Json;
          sizes: string[];
          slug: string;
          sort_order: number;
          updated_at: string;
          variant_stock: Json;
        };
        Insert: {
          badge?: string | null;
          category?: string;
          colors?: string[];
          created_at?: string;
          description?: string;
          details?: string;
          featured?: boolean;
          id?: string;
          image_url?: string | null;
          images?: string[];
          in_stock?: boolean;
          meta_catalog_enabled?: boolean;
          meta_catalog_set?: string;
          name: string;
          original_price?: number | null;
          price?: number;
          size_stock?: Json;
          sizes?: string[];
          slug: string;
          sort_order?: number;
          updated_at?: string;
          variant_stock?: Json;
        };
        Update: {
          badge?: string | null;
          category?: string;
          colors?: string[];
          created_at?: string;
          description?: string;
          details?: string;
          featured?: boolean;
          id?: string;
          image_url?: string | null;
          images?: string[];
          in_stock?: boolean;
          meta_catalog_enabled?: boolean;
          meta_catalog_set?: string;
          name?: string;
          original_price?: number | null;
          price?: number;
          size_stock?: Json;
          sizes?: string[];
          slug?: string;
          sort_order?: number;
          updated_at?: string;
          variant_stock?: Json;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          address: string | null;
          avatar_url: string | null;
          created_at: string;
          email: string | null;
          full_name: string | null;
          id: string;
          phone: string | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          address?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          email?: string | null;
          full_name?: string | null;
          id?: string;
          phone?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          address?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          email?: string | null;
          full_name?: string | null;
          id?: string;
          phone?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      review_replies: {
        Row: {
          admin_user_id: string;
          created_at: string;
          id: string;
          reply: string;
          review_id: string;
          updated_at: string;
        };
        Insert: {
          admin_user_id: string;
          created_at?: string;
          id?: string;
          reply: string;
          review_id: string;
          updated_at?: string;
        };
        Update: {
          admin_user_id?: string;
          created_at?: string;
          id?: string;
          reply?: string;
          review_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "review_replies_review_id_fkey";
            columns: ["review_id"];
            isOneToOne: false;
            referencedRelation: "product_reviews";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "review_replies_review_id_fkey";
            columns: ["review_id"];
            isOneToOne: false;
            referencedRelation: "product_reviews_public";
            referencedColumns: ["id"];
          },
        ];
      };
      site_settings: {
        Row: {
          id: string;
          key: string;
          updated_at: string;
          value: Json;
        };
        Insert: {
          id?: string;
          key: string;
          updated_at?: string;
          value?: Json;
        };
        Update: {
          id?: string;
          key?: string;
          updated_at?: string;
          value?: Json;
        };
        Relationships: [];
      };
      size_charts: {
        Row: {
          active: boolean;
          created_at: string;
          description: string;
          headers: Json;
          id: string;
          name: string;
          rows: Json;
          sort_order: number;
          unit: string;
          updated_at: string;
        };
        Insert: {
          active?: boolean;
          created_at?: string;
          description?: string;
          headers?: Json;
          id?: string;
          name: string;
          rows?: Json;
          sort_order?: number;
          unit?: string;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          created_at?: string;
          description?: string;
          headers?: Json;
          id?: string;
          name?: string;
          rows?: Json;
          sort_order?: number;
          unit?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      suppressed_emails: {
        Row: {
          created_at: string;
          email: string;
          id: string;
          metadata: Json | null;
          reason: string;
        };
        Insert: {
          created_at?: string;
          email: string;
          id?: string;
          metadata?: Json | null;
          reason: string;
        };
        Update: {
          created_at?: string;
          email?: string;
          id?: string;
          metadata?: Json | null;
          reason?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
      wishlists: {
        Row: {
          created_at: string;
          id: string;
          product_id: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          product_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          product_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "wishlists_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      product_reviews_public: {
        Row: {
          comment: string | null;
          created_at: string | null;
          customer_name: string | null;
          id: string | null;
          product_id: string | null;
          rating: number | null;
          title: string | null;
        };
        Insert: {
          comment?: string | null;
          created_at?: string | null;
          customer_name?: never;
          id?: string | null;
          product_id?: string | null;
          rating?: number | null;
          title?: string | null;
        };
        Update: {
          comment?: string | null;
          created_at?: string | null;
          customer_name?: never;
          id?: string | null;
          product_id?: string | null;
          rating?: number | null;
          title?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "product_reviews_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      broadcast_notification: {
        Args: { _link: string; _message: string; _title: string; _type: string };
        Returns: number;
      };
      decrement_size_stock:
        | {
            Args: { _product_id: string; _quantity: number; _size: string };
            Returns: undefined;
          }
        | {
            Args: { _product_id: string; _quantity: number; _size: string };
            Returns: undefined;
          };
      delete_email: {
        Args: { message_id: number; queue_name: string };
        Returns: boolean;
      };
      enqueue_email: {
        Args: { payload: Json; queue_name: string };
        Returns: number;
      };
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      increment_coupon_usage: {
        Args: { _coupon_id: string };
        Returns: undefined;
      };
      is_reviewdone_eligible: { Args: { _user_id: string }; Returns: boolean };
      is_staff: { Args: { _user_id: string }; Returns: boolean };
      move_to_dlq: {
        Args: {
          dlq_name: string;
          message_id: number;
          payload: Json;
          source_queue: string;
        };
        Returns: number;
      };
      place_order: {
        Args: {
          _coupon_code: string;
          _customer_email: string;
          _customer_name: string;
          _customer_phone: string;
          _items: Json;
          _notes: string;
          _payment_method: string;
          _shipping_address: string;
          _shipping_fee: number;
        };
        Returns: string;
      };
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number };
        Returns: {
          message: Json;
          msg_id: number;
          read_ct: number;
        }[];
      };
      track_order:
        | {
            Args: { _email?: string; _order_id?: string; _phone?: string };
            Returns: {
              coupon_code: string;
              created_at: string;
              customer_email: string;
              customer_name: string;
              customer_phone: string;
              discount_amount: number;
              id: string;
              items: Json;
              notes: string;
              payment_method: string;
              shipping_address: string;
              shipping_fee: number;
              status: string;
              subtotal: number;
              total: number;
              updated_at: string;
            }[];
          }
        | {
            Args: { _contact: string; _order_id: string };
            Returns: {
              coupon_code: string;
              created_at: string;
              customer_email: string;
              customer_name: string;
              customer_phone: string;
              discount_amount: number;
              id: string;
              items: Json;
              notes: string;
              payment_method: string;
              shipping_address: string;
              shipping_fee: number;
              status: string;
              subtotal: number;
              total: number;
              updated_at: string;
            }[];
          };
      validate_coupon: {
        Args: { _code: string; _order_amount: number };
        Returns: {
          code: string;
          discount_amount: number;
          discount_type: string;
          discount_value: number;
          id: string;
        }[];
      };
    };
    Enums: {
      app_role: "admin" | "moderator" | "user" | "owner";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Database;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user", "owner"],
    },
  },
} as const;
