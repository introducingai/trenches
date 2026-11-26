import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSkillAlphaSecret, getSupabaseAdminKey, validateSkillAlphaEnv, type SkillAlphaEnvStatus } from "@/lib/env";

let adminClient: SupabaseClient | null | undefined;

// Server-only Supabase admin client. This uses a service-role/secret key and
// must never be imported into client components or browser bundles.
export function getSupabaseAdminClient(): SupabaseClient | null {
  const status = validateSkillAlphaEnv();
  if (!status.hasSupabaseAdmin) {
    adminClient = null;
    return null;
  }

  if (adminClient !== undefined) return adminClient;

  adminClient = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    getSupabaseAdminKey()!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    },
  );
  return adminClient;
}

export { getSkillAlphaSecret, validateSkillAlphaEnv, type SkillAlphaEnvStatus };
