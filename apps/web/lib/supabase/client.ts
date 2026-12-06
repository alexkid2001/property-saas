import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@property-saas/shared";
import { getSupabaseEnv } from "./env";

/** Browser client. Publishable key only — every query is subject to RLS. */
export function createClient() {
  const { url, publishableKey } = getSupabaseEnv();
  return createBrowserClient<Database>(url, publishableKey);
}
