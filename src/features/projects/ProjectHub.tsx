import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { getSupabaseClient } from "../../infrastructure/supabase/client";
import { createProjectService } from "./projectService";
import { createProfileService } from "../onboarding/profileService";
import type { Project as ProjectRecord } from "./project.types";
import {
  Activity, Bell, BookOpen, CheckSquare, ChevronDown, Clock3, Command,
  FileText, Folder, Archive, Grid2X2, Layers3, List, LogOut, Menu, MoreHorizontal,
  Plus, Search, Settings, Star, X, PanelLeftClose, ArrowUpRight, type LucideIcon,
} from "lucide-react";

type Project = ProjectRecord & {
  updated: string;
  visual: "mountain" | "colosseum" | "silk";
  favorite?: boolean;
};

function presentProjects(records: ProjectRecord[]): Project[] {
  return records.map((project, index) => ({
    ...project,
    updated: new Date(project.updatedAt).toLocaleString(),
    visual: index % 3 === 0 ? "mountain" : index % 3 === 1 ? "colosseum" : "silk",
  }));
}

const navItems: { label: string; icon: LucideIcon }[] = [
  { label: "Project Hub", icon: Layers3 },
  { label: "My Tasks", icon: CheckSquare },
  { label: "Notes", icon: FileText },
  { label: "Stories", icon: BookOpen },
  { label: "Files & Assets", icon: Folder },
  { label: "Activity", icon: Activity },
];

function ProjectHub() {
  const { user, signOut } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [creatingProject, setCreatingProject] = useState(false);
  const [activeNav, setActiveNav] = useState("Project Hub");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("updated");
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [projectName, setProjectName] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    setLoadingProjects(true);
    setLoadError("");
    void createProjectService(getSupabaseClient()).list()
      .then((records) => { if (active) setProjects(presentProjects(records)); })
      .catch((cause: unknown) => { if (active) setLoadError(cause instanceof Error ? cause.message : "Unable to load projects."); })
      .finally(() => { if (active) setLoadingProjects(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    if (!user) return;
    void createProfileService(getSupabaseClient()).getOrCreate(user)
      .then((profile) => { if (active) setDisplayName(profile.display_name ?? ""); })
      .catch(() => { if (active) setDisplayName(""); });
    return () => { active = false; };
  }, [user]);

  const reloadProjects = async () => {
    setLoadError("");
    setLoadingProjects(true);
    try {
      setProjects(presentProjects(await createProjectService(getSupabaseClient()).list()));
    } catch (cause) {
      setLoadError(cause instanceof Error ? cause.message : "Unable to load projects.");
    } finally {
      setLoadingProjects(false);
    }
  };

  const visibleProjects = useMemo(() => {
    const filtered = projects.filter((project) =>
      (project.name + " " + project.description).toLowerCase().includes(query.toLowerCase()),
    );
    return [...filtered].sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name);
      if (sort === "oldest") return a.updatedAt.localeCompare(b.updatedAt);
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [projects, query, sort]);

  const openCreateDialog = () => { setEditingProject(null); setProjectName(""); setProjectDescription(""); setDialogOpen(true); };
  const openEditDialog = (project: Project) => { setEditingProject(project); setProjectName(project.name); setProjectDescription(project.description); setDialogOpen(true); };
  const archiveProject = async (project: Project) => {
    if (!window.confirm(`Archive "${project.name}"?`)) return;
    try { await createProjectService(getSupabaseClient()).archive(project.id); setProjects((current) => current.filter((item) => item.id !== project.id)); setNotice(`${project.name} was archived.`); }
    catch (cause) { setActionError(cause instanceof Error ? cause.message : "Project could not be archived."); }
  };

  const createProject = async () => {
    if (!projectName.trim() || creatingProject) return;
    setCreatingProject(true);
    setActionError("");
    try {
      const service = createProjectService(getSupabaseClient());
      if (editingProject) {
        const updated = await service.update(editingProject.id, { name: projectName, description: projectDescription });
        setProjects((current) => current.map((item) => item.id === updated.id
          ? { ...presentProjects([updated])[0], visual: item.visual, favorite: item.favorite }
          : item));
        setNotice("Project details updated.");
      } else {
        const created = await service.create({ name: projectName, description: projectDescription });
        setProjects((current) => [{ ...presentProjects([created])[0], visual: "silk" }, ...current]);
        setNotice("Project saved successfully.");
      }
      setProjectName("");
      setProjectDescription("");
      setEditingProject(null);
      setDialogOpen(false);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Project could not be saved.");
    } finally {
      setCreatingProject(false);
    }
  };

  const toggleFavorite = (id: string) => setProjects((current) =>
    current.map((project) => project.id === id ? { ...project, favorite: !project.favorite } : project),
  );

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? "" : "sidebar--collapsed"}`}>
        <div className="brand-block">
          <div className="brand-mark">A</div>
          {sidebarOpen && <div><strong>ARD Workspace</strong><span>Aura Engine</span></div>}
          <button className="icon-button sidebar-collapse" aria-label="Toggle sidebar" onClick={() => setSidebarOpen(!sidebarOpen)}><PanelLeftClose size={17} /></button>
        </div>
        <div className="nav-caption">{sidebarOpen ? "WORKSPACE" : ""}</div>
        <nav className="main-nav">
          {navItems.map(({ label, icon: Icon }) => (
            <button key={label} className={`nav-item ${activeNav === label ? "active" : ""}`} onClick={() => { setActiveNav(label); if (label !== "Project Hub") setNotice(`${label} view is part of the next implementation stage.`); else setNotice(""); }}>
              <Icon size={19} /><span>{sidebarOpen ? label : ""}</span>
              
            </button>
          ))}
        </nav>
        <div className="sidebar-divider" />
        <div className="project-list-heading">{sidebarOpen && <span>PROJECTS</span>}<button className="icon-button" aria-label="Create project" onClick={openCreateDialog}><Plus size={18}/></button></div>
        {sidebarOpen && <div className="sidebar-projects">
          {projects.slice(0, 5).map((project) => <button key={project.id} onClick={() => window.location.assign(`/projects/${project.id}`)}><span className={`project-dot ${project.visual}`}></span><span>{project.name}</span>{project.favorite && <Star size={14} className="favorite-small" fill="currentColor"/>}</button>)}
        </div>}
        <div className="sidebar-bottom">
          <div className="profile-button"><span className="avatar">{(user?.email?.[0] ?? "A").toUpperCase()}</span>{sidebarOpen && <span><b>{displayName || user?.user_metadata?.display_name || "ARD Creator"}</b><small>{user?.email ?? "Signed in"}</small></span>}<ChevronDown size={15}/></div>
          <button className="nav-item"><Settings size={18}/>{sidebarOpen && <span>Settings</span>}</button>
          <button className="nav-item" onClick={async () => { const { error } = await signOut(); if (error) setNotice(error.message); else window.location.assign("/sign-in"); }}><LogOut size={18}/>{sidebarOpen && <span>Sign out</span>}</button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="mobile-brand"><button className="icon-button" onClick={() => setSidebarOpen(!sidebarOpen)}><Menu size={20}/></button><b>ARD Workspace</b></div>
          <div className="topbar-spacer" />
          <button className="search-shortcut" onClick={() => document.getElementById("project-search")?.focus()}><Search size={17}/><span>Search</span><kbd><Command size={11}/> K</kbd></button>
          <button className="icon-button notification" aria-label="Notifications" onClick={() => setNotice("You are all caught up.")}><Bell size={19}/><i/></button>
          <button className="account-avatar" aria-label="Account menu">A<ChevronDown size={13}/></button>
        </header>

        <div className="content-wrap">
          <section className="hero">
            <div className="hero-copy">
              <div className="eyebrow"><span className="eyebrow-line"/> YOUR CREATIVE COMMAND CENTER</div>
              <h1>Good afternoon, <em>ARD.</em></h1>
              <p>Plan, create, and build your projects in one workspace.</p>
            </div>
            <div className="hero-orb" aria-hidden="true"><span/></div>
          </section>

          <section className="quick-actions" aria-label="Quick actions">
            <QuickAction icon={Plus} title="New Project" subtitle="Create a new workspace" onClick={openCreateDialog} primary/>
            <QuickAction icon={FileText} title="New Note" subtitle="Capture ideas" onClick={() => setNotice("Notes will be connected in the Workspace implementation stage.")}/>
            <QuickAction icon={CheckSquare} title="New Task" subtitle="Add to your workflow" onClick={() => setNotice("Tasks will be connected in the Workspace implementation stage.")}/>
            <QuickAction icon={BookOpen} title="New Story" subtitle="Develop and write" onClick={() => setNotice("Stories will be connected in the Story implementation stage.")}/>
          </section>

          <section className="projects-section">
            <div className="section-heading">
              <div className="section-title"><Layers3 size={23}/><div><h2>Your Projects</h2><p>Your workspaces, ideas, and creations.</p></div></div>
              <div className="section-controls">
                <div className="view-toggle"><button className={layout === "grid" ? "selected" : ""} aria-label="Grid view" onClick={() => setLayout("grid")}><Grid2X2 size={17}/></button><button className={layout === "list" ? "selected" : ""} aria-label="List view" onClick={() => setLayout("list")}><List size={18}/></button></div>
                <button className="primary-button" onClick={openCreateDialog}><Plus size={17}/> New Project</button>
              </div>
            </div>
            <div className="project-filters">
              <label className="project-search"><Search size={18}/><input id="project-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search projects..." /></label>
              <label className="sort-select"><span>Sort:</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="updated">Recently updated</option><option value="name">Name A–Z</option><option value="oldest">Oldest first</option></select><ChevronDown size={15}/></label>
            </div>
            <div className={`project-grid ${layout === "list" ? "project-grid--list" : ""}`}>
              {loadingProjects && <div className="empty-state"><Clock3 size={24}/><b>Loading projects</b><span>Syncing your workspace…</span></div>}
              {!loadingProjects && loadError && <div className="empty-state"><b>Projects could not be loaded</b><span>{loadError}</span><button className="secondary-button" onClick={reloadProjects}>Try again</button></div>}
              {!loadingProjects && !loadError && visibleProjects.map((project) => <ProjectCard key={project.id} project={project} onFavorite={() => toggleFavorite(project.id)} onOpen={() => window.location.assign(`/projects/${project.id}`)} onEdit={() => openEditDialog(project)} onArchive={() => void archiveProject(project)}/>)}
              {!loadingProjects && !loadError && visibleProjects.length === 0 && <div className="empty-state"><Search size={24}/><b>{query ? "No projects found" : "Your workspace is empty"}</b><span>{query ? "Try another search term." : "Create your first project to get started."}</span></div>}
            </div>
          </section>

          <section className="activity-panel">
            <div className="activity-heading"><div><Activity size={21}/><div><h3>Recent Activity</h3><p>The latest updates across your projects.</p></div></div><button onClick={() => setNotice("Activity history is scheduled for a later stage.")}>View all <ArrowUpRight size={15}/></button></div>
            <div className="activity-items"><div className="empty-state"><Activity size={22}/><b>No activity yet</b><span>Project activity will appear here when activity tracking is implemented.</span></div></div>
          </section>
          {actionError && <div className="notice" role="alert"><span>{actionError}</span><button onClick={() => setActionError("")} aria-label="Dismiss"><X size={15}/></button></div>}
          {notice && <div className="notice" role="status"><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Dismiss"><X size={15}/></button></div>}
          <footer className="page-footer"><span>ARD WORKSPACE</span><span>Built for ideas that become real.</span><span>FOUNDATION PREVIEW · 0.1</span></footer>
        </div>
      </main>

      {dialogOpen && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDialogOpen(false); }}>
        <div className="create-modal" role="dialog" aria-modal="true" aria-labelledby="create-title">
          <div className="modal-heading"><div><span className="modal-kicker">PROJECT HUB</span><h2 id="create-title">{editingProject ? "Edit project" : "Create a project"}</h2></div><button className="icon-button" onClick={() => setDialogOpen(false)} aria-label="Close"><X size={19}/></button></div>
          <label>Project name<input autoFocus value={projectName} onChange={(event) => setProjectName(event.target.value)} placeholder="e.g. Next big idea"/></label>
          <label>Description <span className="optional">OPTIONAL</span><textarea value={projectDescription} onChange={(event) => setProjectDescription(event.target.value)} placeholder="What are you building?" rows={3}/></label>
          <div className="modal-actions"><button className="secondary-button" onClick={() => setDialogOpen(false)}>Cancel</button><button className="primary-button" disabled={!projectName.trim() || creatingProject} onClick={createProject}><Plus size={16}/> {creatingProject ? "Saving…" : editingProject ? "Save changes" : "Create project"}</button></div>
          <p className="modal-footnote">Changes are saved to your account. Archived projects are hidden from the active Project Hub.</p>
        </div>
      </div>}
    </div>
  );
}

function QuickAction({ icon: Icon, title, subtitle, onClick, primary = false }: { icon: LucideIcon; title: string; subtitle: string; onClick: () => void; primary?: boolean }) {
  return <button className="quick-action" onClick={onClick}><span className={`quick-icon ${primary ? "quick-icon--primary" : ""}`}><Icon size={20}/></span><span className="quick-copy"><b>{title}</b><small>{subtitle}</small></span><ArrowUpRight className="quick-arrow" size={15}/></button>;
}

function ProjectCard({ project, onFavorite, onOpen, onEdit, onArchive }: { project: Project; onFavorite: () => void; onOpen: () => void; onEdit: () => void; onArchive: () => void }) {
  return <article className={`project-card ${project.favorite ? "project-card--featured" : ""}`}>
    <button className={`project-art project-art--${project.visual}`} onClick={onOpen} aria-label={`Open ${project.name}`}>
      {project.visual === "mountain" && <div className="mountain-scene"><span className="moon"/><span className="peak peak-one"/><span className="peak peak-two"/><span className="ridge"/></div>}
      {project.visual === "colosseum" && <div className="colosseum-scene"><span className="sunset"/><span className="arena">◉ ◉ ◉</span></div>}
      {project.visual === "silk" && <div className="silk-scene"><span/><span/><span/></div>}
    </button>
    <button className={`favorite-button ${project.favorite ? "is-favorite" : ""}`} onClick={onFavorite} aria-label={project.favorite ? "Remove favorite" : "Add favorite"}><Star size={17} fill={project.favorite ? "currentColor" : "none"}/></button>
    <div className="project-card-body">
      <button className="project-name" onClick={onOpen}>{project.name}</button>
      <p>{project.description}</p>
      <div className="project-stats"><span><Folder size={15}/>Workspace</span><span>No modules added</span></div>
      <div className="project-card-footer"><span><Clock3 size={14}/> Updated {project.updated}</span><button className="icon-button" aria-label={`Edit ${project.name}`} onClick={onEdit}><MoreHorizontal size={18}/></button><button className="icon-button" aria-label={`Archive ${project.name}`} onClick={onArchive}><Archive size={16}/></button></div>
    </div>
  </article>;
}


export default ProjectHub;
