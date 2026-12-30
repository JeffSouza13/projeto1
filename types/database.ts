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
        Row: { id: string; name: string; slug: string; client_id: string; system_type: "physiotherapy" | "aesthetics" | "beauty_salon" | "commercial" | "custom"; description: string; access_domain: string | null; status: "active" | "suspended" | "implementing" | "archived"; created_by: string; created_at: string; updated_at: string; suspended_at: string | null; suspension_reason: string | null };
        Insert: { id?: string; name: string; slug: string; client_id: string; system_type?: "physiotherapy" | "aesthetics" | "beauty_salon" | "commercial" | "custom"; description?: string; access_domain?: string | null; status?: "active" | "suspended" | "implementing" | "archived"; created_by: string; created_at?: string; updated_at?: string; suspended_at?: string | null; suspension_reason?: string | null };
        Update: { id?: string; name?: string; slug?: string; client_id?: string; system_type?: "physiotherapy" | "aesthetics" | "beauty_salon" | "commercial" | "custom"; description?: string; access_domain?: string | null; status?: "active" | "suspended" | "implementing" | "archived"; created_by?: string; created_at?: string; updated_at?: string; suspended_at?: string | null; suspension_reason?: string | null };
        Relationships: [];
      };
      child_system_memberships: {
        Row: { id: string; system_id: string; user_id: string; role: "admin" | "member"; status: "active" | "inactive"; created_at: string; updated_at: string };
        Insert: { id?: string; system_id: string; user_id: string; role?: "admin" | "member"; status?: "active" | "inactive"; created_at?: string; updated_at?: string };
        Update: { id?: string; system_id?: string; user_id?: string; role?: "admin" | "member"; status?: "active" | "inactive"; created_at?: string; updated_at?: string };
        Relationships: [];
      };
      clients: {
        Row: { id: string; company_name: string; responsible_name: string; email: string; phone: string | null; document: string | null; address: string | null; notes: string | null; status: "active" | "inactive" | "archived"; created_at: string; updated_at: string; trade_name: string | null; person_type: string | null; segment: string | null; whatsapp: string | null; postal_code: string | null; street: string | null; address_number: string | null; complement: string | null; district: string | null; city: string | null; state: string | null; account_user_id: string | null };
        Insert: { id?: string; company_name: string; responsible_name: string; email: string; phone?: string | null; document?: string | null; address?: string | null; notes?: string | null; status?: "active" | "inactive" | "archived"; created_at?: string; updated_at?: string; trade_name?: string | null; person_type?: string | null; segment?: string | null; whatsapp?: string | null; postal_code?: string | null; street?: string | null; address_number?: string | null; complement?: string | null; district?: string | null; city?: string | null; state?: string | null; account_user_id?: string | null };
        Update: { id?: string; company_name?: string; responsible_name?: string; email?: string; phone?: string | null; document?: string | null; address?: string | null; notes?: string | null; status?: "active" | "inactive" | "archived"; created_at?: string; updated_at?: string; trade_name?: string | null; person_type?: string | null; segment?: string | null; whatsapp?: string | null; postal_code?: string | null; street?: string | null; address_number?: string | null; complement?: string | null; district?: string | null; city?: string | null; state?: string | null; account_user_id?: string | null };
        Relationships: [];
      };
      platform_permissions: {
        Row: { id: string; key: string; name: string; description: string; created_at: string };
        Insert: { id?: string; key: string; name: string; description?: string; created_at?: string };
        Update: { id?: string; key?: string; name?: string; description?: string; created_at?: string };
        Relationships: [];
      };
      platform_member_permissions: {
        Row: { id: string; user_id: string; permission_id: string; created_at: string };
        Insert: { id?: string; user_id: string; permission_id: string; created_at?: string };
        Update: { id?: string; user_id?: string; permission_id?: string; created_at?: string };
        Relationships: [];
      };
      system_branding: {
        Row: { system_id: string; company_name: string | null; primary_color: string | null; secondary_color: string | null; logo_url: string | null };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      system_settings: {
        Row: { id: string; system_id: string; company_name: string | null; logo_url: string | null; primary_color: string | null; secondary_color: string | null; contact_email: string | null; contact_phone: string | null; settings: Record<string, unknown>; created_at: string; updated_at: string };
        Insert: { id?: string; system_id: string; company_name?: string | null; logo_url?: string | null; primary_color?: string | null; secondary_color?: string | null; contact_email?: string | null; contact_phone?: string | null; settings?: Record<string, unknown>; created_at?: string; updated_at?: string };
        Update: { id?: string; system_id?: string; company_name?: string | null; logo_url?: string | null; primary_color?: string | null; secondary_color?: string | null; contact_email?: string | null; contact_phone?: string | null; settings?: Record<string, unknown>; created_at?: string; updated_at?: string };
        Relationships: [];
      };
      system_modules: {
        Row: { id: string; system_id: string; module_key: string; enabled: boolean; created_at: string; updated_at: string };
        Insert: { id?: string; system_id: string; module_key: string; enabled?: boolean; created_at?: string; updated_at?: string };
        Update: { id?: string; system_id?: string; module_key?: string; enabled?: boolean; created_at?: string; updated_at?: string };
        Relationships: [];
      };
      audit_logs: {
        Row: { id: string; actor_user_id: string | null; client_id: string | null; system_id: string | null; action: string; entity_type: string; entity_id: string | null; metadata: Record<string, unknown>; created_at: string };
        Insert: { id?: string; actor_user_id?: string | null; client_id?: string | null; system_id?: string | null; action: string; entity_type: string; entity_id?: string | null; metadata?: Record<string, unknown>; created_at?: string };
        Update: { id?: string; actor_user_id?: string | null; client_id?: string | null; system_id?: string | null; action?: string; entity_type?: string; entity_id?: string | null; metadata?: Record<string, unknown>; created_at?: string };
        Relationships: [];
      };
      system_permissions: {
        Row: { id: string; key: string; name: string; description: string; created_at: string };
        Insert: { id?: string; key: string; name: string; description?: string; created_at?: string };
        Update: { id?: string; key?: string; name?: string; description?: string; created_at?: string };
        Relationships: [];
      };
      system_member_permissions: {
        Row: { id: string; system_id: string; user_id: string; permission_id: string; created_at: string };
        Insert: { id?: string; system_id: string; user_id: string; permission_id: string; created_at?: string };
        Update: { id?: string; system_id?: string; user_id?: string; permission_id?: string; created_at?: string };
        Relationships: [];
      };
      tenant_customers: {
        Row: { id: string; system_id: string; full_name: string; email: string | null; phone: string | null; notes: string; status: "active" | "inactive"; created_at: string; updated_at: string };
        Insert: { id?: string; system_id: string; full_name: string; email?: string | null; phone?: string | null; notes?: string; status?: "active" | "inactive"; created_at?: string; updated_at?: string };
        Update: { id?: string; system_id?: string; full_name?: string; email?: string | null; phone?: string | null; notes?: string; status?: "active" | "inactive"; created_at?: string; updated_at?: string };
        Relationships: [];
      };
      tenant_appointments: {
        Row: { id: string; system_id: string; title: string; customer_name: string; starts_at: string; status: "scheduled" | "completed" | "canceled"; notes: string; created_at: string; updated_at: string };
        Insert: { id?: string; system_id: string; title: string; customer_name?: string; starts_at: string; status?: "scheduled" | "completed" | "canceled"; notes?: string; created_at?: string; updated_at?: string };
        Update: { id?: string; system_id?: string; title?: string; customer_name?: string; starts_at?: string; status?: "scheduled" | "completed" | "canceled"; notes?: string; created_at?: string; updated_at?: string };
        Relationships: [];
      };
      tenant_finance_entries: {
        Row: { id: string; system_id: string; description: string; direction: "income" | "expense"; amount: number; due_on: string; status: "pending" | "paid" | "canceled"; notes: string; created_at: string; updated_at: string };
        Insert: { id?: string; system_id: string; description: string; direction: "income" | "expense"; amount: number; due_on: string; status?: "pending" | "paid" | "canceled"; notes?: string; created_at?: string; updated_at?: string };
        Update: { id?: string; system_id?: string; description?: string; direction?: "income" | "expense"; amount?: number; due_on?: string; status?: "pending" | "paid" | "canceled"; notes?: string; created_at?: string; updated_at?: string };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: { provision_child_system: { Args: { payload: Record<string, unknown>; actor: string }; Returns: Database["public"]["Tables"]["child_systems"]["Row"] }; provision_client_account: { Args: { payload: Record<string, unknown>; account_id: string; actor: string }; Returns: Database["public"]["Tables"]["clients"]["Row"] } };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
