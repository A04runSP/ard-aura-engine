import { useEffect, useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { createMemberService } from "../members/memberService";
import { getSupabaseClient } from "../../infrastructure/supabase/client";
import { createProjectService } from "./projectService";
import type { Project } from "./project.types";

export default function ProjectPage() {
  const projectId = window.location.pathname.split("/")[2] ?? "";
  const { user } = useAuth();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [myRole, setMyRole] = useState<string | null>(null);
  const [memberCount, setMemberCount] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const client = getSupabaseClient();
    void createProjectService(client).get(projectId)
      .then(async (value) => {
        if (!active) return;
        setProject(value);
        if (value && user) {
          const members = createMemberService(client);
          const [role, list] = await Promise.all([
            members.getMyRole(projectId, user.id, value.ownerId),
            members.listForProject(projectId),
          ]);
          if (active) {
            setMyRole(role);
            setMemberCount(list.length + 1);
          }
        }
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "Unable to load this project.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [projectId, user]);

  let content;
  if (loading) {
    content = <><h1>Loading project</h1><p>Retrieving your project workspace…</p></>;
  } else if (error) {
    content = <><h1>Project unavailable</h1><p>{error}</p></>;
  } else if (!project) {
    content = <><h1>Project not found</h1><p>This project may have been archived or you may not have access.</p></>;
  } else {
    content = (
      <>
        <h1>{project.name}</h1>
        <p>{project.description || "Your project workspace is ready."}</p>
        <p>Created {new Date(project.createdAt).toLocaleDateString()}</p>
        {myRole && <p>Your role: {myRole} · {memberCount ?? 1} workspace member{(memberCount ?? 1) === 1 ? "" : "s"}</p>}
      </>
    );
  }

  return (
    <main className="foundation-state">
      <div className="foundation-state__content">
        <span className="foundation-state__eyebrow">ARD WORKSPACE / PROJECT</span>
        {content}
        <a className="foundation-state__link" href="/project-hub">Return to Project Hub</a>
      </div>
    </main>
  );
}
