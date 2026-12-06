import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../infrastructure/supabase/database.types";
import { normalizeProjectInput, validateProjectInput } from "../../security/validation";
import { mapProject, type CreateProjectInput, type Project, type UpdateProjectInput } from "./project.types";

type Client = SupabaseClient<Database>;

export class ProjectServiceError extends Error {
  constructor(message: string, readonly code?: string) {
    super(message);
    this.name = "ProjectServiceError";
  }
}

function fail(error: { message: string; code?: string } | null): never | void {
  if (error) throw new ProjectServiceError(error.message, error.code);
}

export function createProjectService(client: Client) {
  return {
    async list(): Promise<Project[]> {
      const { data, error } = await client.from("projects").select("*").is("archived_at", null).order("updated_at", { ascending: false });
      fail(error);
      return (data ?? []).map(mapProject);
    },
    async get(projectId: string): Promise<Project | null> {
      const { data, error } = await client.from("projects").select("*").eq("id", projectId).is("archived_at", null).maybeSingle();
      fail(error);
      return data ? mapProject(data) : null;
    },
    async create(input: CreateProjectInput): Promise<Project> {
      const issue = validateProjectInput(input);
      if (issue) throw new ProjectServiceError(issue, "VALIDATION");
      const normalized = normalizeProjectInput(input);
      const { data: id, error: createError } = await client.rpc("create_project", {
        p_name: normalized.name,
        p_description: normalized.description ?? null,
      });
      fail(createError);
      if (!id) throw new ProjectServiceError("Project creation returned no project ID.");
      const created = await this.get(id);
      if (!created) throw new ProjectServiceError("Project was created but could not be loaded.");
      return created;
    },
    async update(projectId: string, input: UpdateProjectInput): Promise<Project> {
      const issue = validateProjectInput(input);
      if (issue) throw new ProjectServiceError(issue, "VALIDATION");
      const normalized = normalizeProjectInput(input);
      const { data, error } = await client
        .from("projects")
        .update(normalized)
        .eq("id", projectId)
        .select("id")
        .maybeSingle();
      fail(error);
      if (!data) {
        throw new ProjectServiceError("Project is unavailable or you do not have permission to update it.");
      }
      const updated = await this.get(projectId);
      if (!updated) throw new ProjectServiceError("Project is unavailable or you do not have permission to update it.");
      return updated;
    },
    async archive(projectId: string): Promise<void> {
      const { error } = await client.rpc("archive_project", { p_project_id: projectId });
      fail(error);
    },
  };
}
