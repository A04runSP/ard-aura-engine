import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../infrastructure/supabase/database.types";

type Client = SupabaseClient<Database>;
export type ProjectMember = Database["public"]["Tables"]["project_members"]["Row"];

export function createMemberService(client: Client) {
  return {
    async listForProject(projectId: string): Promise<ProjectMember[]> {
      const { data, error } = await client.from("project_members").select("*").eq("project_id", projectId).order("joined_at", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
    async getMyRole(projectId: string, userId: string, ownerId: string): Promise<"owner" | "admin" | "editor" | "viewer" | null> {
      if (ownerId === userId) return "owner";
      const { data, error } = await client.from("project_members").select("role").eq("project_id", projectId).eq("user_id", userId).maybeSingle();
      if (error) throw error;
      return data?.role ?? null;
    },
  };
}
