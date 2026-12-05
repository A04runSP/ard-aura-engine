export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: { id: string; display_name: string | null; avatar_path: string | null; created_at: string; updated_at: string };
        Insert: { id: string; display_name?: string | null; avatar_path?: string | null };
        Update: { display_name?: string | null; avatar_path?: string | null };
        Relationships: [];
      };
      projects: {
        Row: { id: string; owner_id: string; name: string; description: string | null; created_at: string; updated_at: string; archived_at: string | null };
        Insert: { id?: string; owner_id: string; name: string; description?: string | null; created_at?: string; updated_at?: string; archived_at?: string | null };
        Update: { name?: string; description?: string | null; updated_at?: string };
        Relationships: [];
      };
      project_members: {
        Row: { id: string; project_id: string; user_id: string; role: "admin" | "editor" | "viewer"; invited_by: string | null; joined_at: string };
        Insert: { id?: string; project_id: string; user_id: string; role: "admin" | "editor" | "viewer"; invited_by?: string | null };
        Update: { role?: "admin" | "editor" | "viewer" };
        Relationships: [];
      };
      project_settings: {
        Row: { project_id: string; preferences: Json; created_at: string; updated_at: string };
        Insert: { project_id: string; preferences?: Json; created_at?: string; updated_at?: string };
        Update: { preferences?: Json; updated_at?: string };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      create_project: { Args: { p_name: string; p_description?: string | null }; Returns: string };
      archive_project: { Args: { p_project_id: string }; Returns: undefined };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
