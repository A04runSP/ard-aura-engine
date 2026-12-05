import { useEffect, useState } from "react";
import WorkspaceGate from "./features/auth/WorkspaceGate";
import ProjectPage from "./features/projects/ProjectPage";
import OnboardingPage from "./features/onboarding/OnboardingPage";
import AuthPage from "./features/auth/AuthPage";
import { AuthProvider, useAuth } from "./features/auth/AuthProvider";
import { AppErrorBoundary } from "./app/AppErrorBoundary";
import { normalizePath, resolveRoute } from "./shared/lib/routePath.mjs";

function NotFoundPage() {
  return (
    <main className="foundation-state">
      <div className="foundation-state__content">
        <span className="foundation-state__eyebrow">ARD WORKSPACE</span>
        <h1>Page not found</h1>
        <p>The address does not match a page in this workspace.</p>
        <a className="foundation-state__link" href="/project-hub">Return to Project Hub</a>
      </div>
    </main>
  );
}

function AppRouter() {
  const [pathname, setPathname] = useState(() => normalizePath(window.location.pathname));
  const { user, loading, configured } = useAuth();

  useEffect(() => {
    const handlePopState = () => setPathname(normalizePath(window.location.pathname));
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  if (loading) {
    return <main className="foundation-state"><div className="foundation-state__content"><span className="foundation-state__eyebrow">ARD WORKSPACE</span><h1>Restoring your session</h1><p>Checking your secure sign-in state…</p></div></main>;
  }

  const route = resolveRoute(pathname);
  if (route === "sign-in") return user ? <WorkspaceGate /> : <AuthPage mode="sign-in" />;
  if (route === "sign-up") return user ? <WorkspaceGate /> : <AuthPage mode="sign-up" />;
  if (route === "project-hub") {
    if (!configured) return <AuthPage mode="sign-in" />;
    return user ? <WorkspaceGate /> : <AuthPage mode="sign-in" />;
  }
  if (route === "onboarding") return user ? <OnboardingPage /> : <AuthPage mode="sign-in" />;
  if (route === "project-detail") return user ? <ProjectPage /> : <AuthPage mode="sign-in" />;
  return <NotFoundPage />;
}

export default function App() {
  return (
    <AppErrorBoundary>
      <AuthProvider>
        <AppRouter />
      </AuthProvider>
    </AppErrorBoundary>
  );
}
