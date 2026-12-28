export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: { id: string; full_name: string; role: "owner" | "platform_staff" | "user"; status: "active" | "inactive"; created_at: string; updated_at: string };
        Insert: { id: string; full_name: string; role?: "owner" | "platform_staff" | "user"; status?: "active" | "inactive"; created_at?: string; updated_at?: string };
        Update: { id?: string; full_name?: string; role?: "owner" | "platform_staff" | "user"; status?: "active" | "inactive"; created_at?: string; updated_at?: string };
        Relationships: [];
      };
      child_systems: {
        Row: { id: string; name: string; slug: string; status: "active" | "inactive"; created_by: string; created_at: string; updated_at: string };
        Insert: { id?: string; name: string; slug: string; status?: "active" | "inactive"; created_by: string; created_at?: string; updated_at?: string };
        Update: { id?: string; name?: string; slug?: string; status?: "active" | "inactive"; created_by?: string; created_at?: string; updated_at?: string };
        Relationships: [];
      };
      child_system_memberships: {
        Row: { id: string; system_id: string; user_id: string; role: "admin" | "member"; status: "active" | "inactive"; created_at: string; updated_at: string };
        Insert: { id?: string; system_id: string; user_id: string; role?: "admin" | "member"; status?: "active" | "inactive"; created_at?: string; updated_at?: string };
        Update: { id?: string; system_id?: string; user_id?: string; role?: "admin" | "member"; status?: "active" | "inactive"; created_at?: string; updated_at?: string };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
