import test from "node:test";
import assert from "node:assert/strict";
import { normalizePath, resolveRoute, getProjectId } from "../../src/shared/lib/routePath.mjs";

test("normalizes repeated and trailing slashes", () => {
  assert.equal(normalizePath("project-hub///"), "/project-hub");
  assert.equal(normalizePath("//"), "/");
  assert.equal(normalizePath("/"), "/");
});

test("resolves the Project Hub routes", () => {
  assert.equal(resolveRoute("/"), "project-hub");
  assert.equal(resolveRoute("/project-hub/"), "project-hub");
});

test("resolves authentication and onboarding routes", () => {
  assert.equal(resolveRoute("/sign-in"), "sign-in");
  assert.equal(resolveRoute("/sign-up"), "sign-up");
  assert.equal(resolveRoute("/onboarding"), "onboarding");
});

test("resolves UUID project routes and extracts their identifiers", () => {
  const projectId = "550e8400-e29b-41d4-a716-446655440000";
  assert.equal(resolveRoute(`/projects/${projectId}`), "project-detail");
  assert.equal(getProjectId(`/projects/${projectId}`), projectId);
  assert.equal(resolveRoute("/projects/123"), "not-found");
});

test("unknown paths resolve to the not-found state", () => {
  assert.equal(resolveRoute("/settings"), "not-found");
});
