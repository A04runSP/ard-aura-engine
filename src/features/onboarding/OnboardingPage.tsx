import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../auth/AuthProvider";
import { getSupabaseClient } from "../../infrastructure/supabase/client";
import { createProfileService, type Profile } from "./profileService";
import { TextField } from "../../shared/components/TextField";

export default function OnboardingPage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    if (!user) return;
    void createProfileService(getSupabaseClient()).getOrCreate(user)
      .then((value) => {
        if (!active) return;
        setProfile(value);
        setDisplayName(value.display_name ?? "");
      })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Unable to load your profile."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !displayName.trim()) return;
    setSaving(true);
    setError("");
    try {
      const updated = await createProfileService(getSupabaseClient()).updateDisplayName(user.id, displayName);
      setProfile(updated);
      window.location.assign("/project-hub");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save your profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="foundation-state">
      <div className="foundation-state__content">
        <span className="foundation-state__eyebrow">ARD WORKSPACE / PROFILE</span>
        <h1>Set up your profile</h1>
        {loading ? <p>Preparing your account…</p> : profile ? (
          <form className="auth-form" onSubmit={handleSubmit}>
            <TextField label="Display name" name="displayName" value={displayName} onChange={(event) => setDisplayName(event.target.value)} minLength={1} maxLength={80} required />
            {error && <p className="auth-message auth-message--error" role="alert">{error}</p>}
            <button className="primary-button" type="submit" disabled={saving || !displayName.trim()}>{saving ? "Saving…" : "Continue to workspace"}</button>
          </form>
        ) : <><p>{error || "Your profile could not be loaded."}</p><button className="secondary-button" onClick={() => window.location.reload()}>Try again</button></>}
      </div>
    </main>
  );
}
