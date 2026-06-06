import type { Role } from "./types";

/**
 * Client-safe role helpers (no server-only imports like next/headers),
 * so they can be used from Client Components such as the sidebar.
 */
export function isManager(role: Role): boolean {
  return role === "owner" || role === "admin" || role === "coordinator";
}

