import type { CreateProjectInput, UpdateProjectInput } from "../features/projects/project.types";

export function validateProjectInput(input: CreateProjectInput | UpdateProjectInput): string | null {
  if ("name" in input && input.name !== undefined) {
    const name = input.name.trim();
    if (!name || name.length > 120) return "Project name must be between 1 and 120 characters.";
  }
  if (input.description != null && input.description.length > 2000) {
    return "Project description must be 2,000 characters or fewer.";
  }
  return null;
}

export function normalizeProjectInput<T extends CreateProjectInput | UpdateProjectInput>(input: T): T {
  return {
    ...input,
    ...("name" in input && input.name !== undefined ? { name: input.name.trim() } : {}),
    ...("description" in input && input.description !== undefined
      ? { description: input.description?.trim() || null }
      : {}),
  };
}
