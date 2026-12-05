import { useEffect, useState } from "react";
import { useAuth } from "./AuthProvider";
import { getSupabaseClient } from "../../infrastructure/supabase/client";
import { createProfileService } from "../onboarding/profileService";
import ProjectHub from "../projects/ProjectHub";

export default function WorkspaceGate() {
  const { user } = useAuth();
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    if (!user) return;
    void createProfileService(getSupabaseClient()).getOrCreate(user)
      .then((profile) => {
        if (!active) return;
        if (!profile.display_name?.trim()) {
          window.location.replace("/onboarding");
          return;
        }
        setReady(true);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "Unable to prepare your profile.");
      });
    return () => { active = false; };
  }, [user]);

  if (error) {
    return <main className="foundation-state"><div className="foundation-state__content"><span className="foundation-state__eyebrow">ARD WORKSPACE</span><h1>Workspace unavailable</h1><p>{error}</p><button className="secondary-button" onClick={() => window.location.reload()}>Try again</button></div></main>;
  }
  if (!ready) {
    return <main className="foundation-state"><div className="foundation-state__content"><span className="foundation-state__eyebrow">ARD WORKSPACE</span><h1>Preparing your workspace</h1><p>Checking your profile and access…</p></div></main>;
  }
  return <ProjectHub />;
}
