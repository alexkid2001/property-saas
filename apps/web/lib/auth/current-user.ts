import "server-only";
import { cache } from "react";
import type { Enums } from "@property-saas/shared";
import { createClient } from "@/lib/supabase/server";

export type CurrentUser = {
  id: string;
  email: string;
  organization: { id: string; name: string } | null;
  role: Enums<"organization_role"> | null;
};

/**
 * Resolves the signed-in user and their organization membership, or `null` when signed out.
 * Cached per request so layouts and pages can both call it.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const claims = claimsData?.claims;
  if (!claims?.sub) {
    return null;
  }

  const { data: membership, error } = await supabase
    .from("organization_members")
    .select("role, organization:organizations(id, name)")
    .eq("user_id", claims.sub)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) {
    throw new Error(`Failed to load organization membership: ${error.message}`);
  }

  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : "",
    organization: membership?.organization ?? null,
    role: membership?.role ?? null,
  };
});
