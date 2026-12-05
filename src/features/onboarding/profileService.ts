import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { Database } from "../../infrastructure/supabase/database.types";

type Client = SupabaseClient<Database>;
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];

export function createProfileService(client: Client) {
  return {
    async getOrCreate(user: User): Promise<Profile> {
      const { data: existing, error: readError } = await client.from("profiles").select("*").eq("id", user.id).maybeSingle();
      if (readError) throw readError;
      if (existing) return existing;

      const metadataName = user.user_metadata?.display_name;
      const displayName = typeof metadataName === "string" ? metadataName.trim().slice(0, 80) || null : null;
      const { data: created, error: insertError } = await client
        .from("profiles")
        .upsert({ id: user.id, display_name: displayName }, { onConflict: "id", ignoreDuplicates: true })
        .select("*")
        .maybeSingle();
      if (insertError) throw insertError;
      if (created) return created;

      const { data: raced, error: retryError } = await client.from("profiles").select("*").eq("id", user.id).single();
      if (retryError) throw retryError;
      return raced;
    },
    async updateDisplayName(userId: string, displayName: string): Promise<Profile> {
      const normalized = displayName.trim();
      if (!normalized || normalized.length > 80) throw new Error("Display name must be between 1 and 80 characters.");
      const { data, error } = await client.from("profiles").update({ display_name: normalized }).eq("id", userId).select("*").single();
      if (error) throw error;
      return data;
    },
  };
}
