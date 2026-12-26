export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: { id: string; full_name: string; role: "admin" | "user"; status: "active" | "inactive"; created_at: string; updated_at: string };
        Insert: { id: string; full_name: string; role?: "admin" | "user"; status?: "active" | "inactive"; created_at?: string; updated_at?: string };
        Update: { id?: string; full_name?: string; role?: "admin" | "user"; status?: "active" | "inactive"; created_at?: string; updated_at?: string };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
