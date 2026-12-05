export type ProjectRecord = {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
};

export type Project = {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
};

export type CreateProjectInput = { name: string; description?: string | null };
export type UpdateProjectInput = { name?: string; description?: string | null };

export function mapProject(record: ProjectRecord): Project {
  return {
    id: record.id,
    ownerId: record.owner_id,
    name: record.name,
    description: record.description ?? "",
    createdAt: record.created_at,
    updatedAt: record.updated_at,
    archivedAt: record.archived_at,
  };
}
