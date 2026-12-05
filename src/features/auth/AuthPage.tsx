import { useState, type FormEvent } from "react";
import { ArrowRight, LockKeyhole, Sparkles } from "lucide-react";
import { useAuth } from "./AuthProvider";
import { TextField } from "../../shared/components/TextField";
import { Button } from "../../shared/components/Button";
import "./auth.css";

type AuthPageProps = { mode: "sign-in" | "sign-up" };

export default function AuthPage({ mode }: AuthPageProps) {
  const isSignUp = mode === "sign-up";
  const { configured, signIn, signUp, signInWithGoogle } = useAuth();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      if (isSignUp) {
        const result = await signUp(email.trim(), password, displayName);
        if (result.error) throw result.error;
        if (result.needsEmailConfirmation) {
          setNotice("Account created. Check your email to confirm your address, then sign in.");
          return;
        }
      } else {
        const result = await signIn(email.trim(), password);
        if (result.error) throw result.error;
      }
      window.location.assign(isSignUp ? "/onboarding" : "/project-hub");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Authentication failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogleSignIn() {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const result = await signInWithGoogle();
      if (result.error) throw result.error;
      // Supabase redirects the browser to Google's consent screen automatically.
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Google sign-in failed. Please try again.");
      setBusy(false);
    }
  }

  return (
    <main className="auth-screen">
      <section className="auth-card" aria-labelledby="auth-title">
        <div className="auth-brand">
          <span className="auth-mark">A</span>
          <span><strong>ARD Workspace</strong><small>Aura Engine</small></span>
        </div>
        <div className="auth-intro">
          <span className="auth-kicker"><Sparkles size={14} /> YOUR CREATIVE COMMAND CENTER</span>
          <h1 id="auth-title">{isSignUp ? "Create your space." : "Welcome back."}</h1>
          <p>{isSignUp ? "Start building your ideas in one organised workspace." : "Sign in to continue to your ARD Workspace."}</p>
        </div>
        {!configured ? (
          <div className="auth-message auth-message--warning" role="status">
            Authentication is not connected yet. The deployment needs <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> configured before accounts can be used.
          </div>
        ) : (
          <>
            <form className="auth-form" onSubmit={handleSubmit}>
              {isSignUp && <TextField label="Display name" name="displayName" autoComplete="name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} required />}
              <TextField label="Email address" name="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
              <TextField label="Password" name="password" type="password" autoComplete={isSignUp ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} hint={isSignUp ? "Use at least 8 characters." : undefined} required />
              {error && <p className="auth-message auth-message--error" role="alert">{error}</p>}
              {notice && <p className="auth-message auth-message--success" role="status">{notice}</p>}
              <Button type="submit" variant="primary" disabled={busy || !email.trim() || password.length < 8 || (isSignUp && !displayName.trim())} trailingIcon={<ArrowRight size={17} />}>
                {busy ? "Please wait…" : isSignUp ? "Create account" : "Sign in"}
              </Button>
            </form>
            <div className="auth-social">
              <div className="auth-method-divider"><span>OR</span></div>
              <Button
                type="button"
                variant="secondary"
                className="auth-google-button"
                disabled={busy}
                onClick={handleGoogleSignIn}
                leadingIcon={<span className="auth-google-mark" aria-hidden="true">G</span>}
              >
                Continue with Google
              </Button>
            </div>
          </>
        )}
        <div className="auth-switch">
          {isSignUp ? "Already have an account?" : "New to ARD Workspace?"}
          <a href={isSignUp ? "/sign-in" : "/sign-up"}>{isSignUp ? "Sign in" : "Create account"}</a>
        </div>
        <div className="auth-security"><LockKeyhole size={14} /> Secure sign-in powered by Supabase Auth</div>
      </section>
      <div className="auth-backdrop" aria-hidden="true"><span /><span /><span /></div>
    </main>
  );
}
