const projectRoute = /^\/projects\/([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i;

export function normalizePath(pathname) {
  const withLeadingSlash = pathname.startsWith("/") ? pathname : `/${pathname}`;
  const collapsed = withLeadingSlash.replace(/\/{2,}/g, "/");
  if (collapsed === "/") return "/";
  return collapsed.replace(/\/+$/, "");
}

export function resolveRoute(pathname) {
  const path = normalizePath(pathname);
  if (path === "/") return "home";
  if (path === "/project-hub") return "project-hub";
  if (path === "/sign-in") return "sign-in";
  if (path === "/sign-up") return "sign-up";
  if (path === "/onboarding") return "onboarding";
  if (projectRoute.test(path)) return "project-detail";
  return "not-found";
}

export function getProjectId(pathname) {
  return normalizePath(pathname).match(projectRoute)?.[1] ?? null;
}
