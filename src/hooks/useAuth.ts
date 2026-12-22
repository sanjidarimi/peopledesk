import { useContext } from "react";
import { AuthContext } from "@/contexts/AuthContext";
import type { AppRole, AuthContextValue, UserProfile } from "@/contexts/AuthContext";

export type { AppRole, AuthContextValue, UserProfile };

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
