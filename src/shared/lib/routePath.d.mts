export function normalizePath(pathname: string): string;
export type AppRoute = "home" | "project-hub" | "sign-in" | "sign-up" | "onboarding" | "project-detail" | "not-found";
export function resolveRoute(pathname: string): AppRoute;
export function getProjectId(pathname: string): string | null;
