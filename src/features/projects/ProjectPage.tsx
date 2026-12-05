import { useEffect, useState } from "react";
import { getSupabaseClient } from "../../infrastructure/supabase/client";
import { createProjectService } from "./projectService";
import type { Project } from "./project.types";

export default function ProjectPage() {
  const projectId = window.location.pathname.split("/")[2] ?? "";
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    void createProjectService(getSupabaseClient()).get(projectId)
      .then((value) => { if (active) setProject(value); })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Unable to load this project."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [projectId]);

  return (
    <main className="foundation-state">
      <div className="foundation-state__content">
        <span className="foundation-state__eyebrow">ARD WORKSPACE / PROJECT</span>
        {loading ? <><h1>Loading project</h1><p>Retrieving your project workspace…</p></> :
          error ? <><h1>Project unavailable</h1><p>{error}</p></> :
          !project ? <><h1>Project not found</h1><p>This project may have been archived or you may not have access.</p></> :
          <><h1>{project.name}</h1><p>{project.description || "Your project workspace is ready."}</p><p>Created {new Date(project.createdAt).toLocaleDateString()}</p></>}
        <a className="foundation-state__link" href="/project-hub">Return to Project Hub</a>
      </div>
    </main>
  );
}
