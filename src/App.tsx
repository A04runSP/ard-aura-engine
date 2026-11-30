import { useEffect, useState } from "react";
import ProjectHub from "./features/projects/ProjectHub";
import AuthPage from "./features/auth/AuthPage";
import { AuthProvider, useAuth } from "./features/auth/AuthProvider";
import { AppErrorBoundary } from "./app/AppErrorBoundary";
import { normalizePath } from "./shared/lib/routePath.mjs";

function NotFoundPage() {
  return (
    <main className="foundation-state">
      <div className="foundation-state__content">
        <span className="foundation-state__eyebrow">ARD WORKSPACE</span>
        <h1>Page not found</h1>
        <p>The address does not match a page in this workspace.</p>
        <a className="foundation-state__link" href="/">Return to Project Hub</a>
      </div>
    </main>
  );
}

function AppRouter() {
  const [pathname, setPathname] = useState(() => normalizePath(window.location.pathname));
  const { user, loading } = useAuth();

  useEffect(() => {
    const handlePopState = () => setPathname(normalizePath(window.location.pathname));
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  if (loading) {
    return <main className="foundation-state"><div className="foundation-state__content"><span className="foundation-state__eyebrow">ARD WORKSPACE</span><h1>Restoring your session</h1><p>Checking your secure sign-in state…</p></div></main>;
  }

  if (pathname === "/sign-in") return user ? <ProjectHub /> : <AuthPage mode="sign-in" />;
  if (pathname === "/sign-up") return user ? <ProjectHub /> : <AuthPage mode="sign-up" />;
  if (pathname === "/" || pathname === "/project-hub") {
    return user ? <ProjectHub /> : <AuthPage mode="sign-in" />;
  }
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
