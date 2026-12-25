import type { Location } from "react-router-dom";

interface RedirectLocationState {
  from?: Pick<Location, "pathname" | "search" | "hash">;
}

/**
 * Resolves a safe internal redirect path from router location state.
 * Falls back to "/dashboard" if missing or unsafe.
 */
export function getSafeRedirectPath(state: unknown): string {
  if (!state || typeof state !== "object") return "/dashboard";
  const from = (state as RedirectLocationState).from;
  if (!from || typeof from.pathname !== "string") return "/dashboard";
  const candidate = `${from.pathname}${from.search ?? ""}${from.hash ?? ""}`;
  if (
    !candidate.startsWith("/") ||
    candidate.startsWith("//") ||
    candidate === "/login" ||
    candidate === "/reset-password"
  ) {
    return "/dashboard";
  }
  return candidate;
}
