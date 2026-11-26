const DEV_SKILL_SECRET = "meme-surgery-dev-skill-secret-change-me";

let warned = false;

export type SkillAlphaEnvStatus = {
  missing: string[];
  hasSupabaseAdmin: boolean;
  hasSkillSecret: boolean;
  isMemoryFallback: boolean;
  serviceKeyName: "SUPABASE_SERVICE_ROLE_KEY" | "SUPABASE_SECRET_KEY" | null;
};

function envValues() {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  return {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    SUPABASE_ADMIN_KEY: serviceRoleKey ?? secretKey,
    MEME_SURGERY_SKILL_SECRET: process.env.MEME_SURGERY_SKILL_SECRET,
    serviceKeyName: serviceRoleKey
      ? "SUPABASE_SERVICE_ROLE_KEY"
      : secretKey
        ? "SUPABASE_SECRET_KEY"
        : null,
  };
}

export function validateSkillAlphaEnv(): SkillAlphaEnvStatus {
  const env = envValues();
  const required: Array<[string, string | null | undefined]> = [
    ["NEXT_PUBLIC_SUPABASE_URL", env.NEXT_PUBLIC_SUPABASE_URL],
    ["NEXT_PUBLIC_SUPABASE_ANON_KEY", env.NEXT_PUBLIC_SUPABASE_ANON_KEY],
    ["SUPABASE_SERVICE_ROLE_KEY or SUPABASE_SECRET_KEY", env.SUPABASE_ADMIN_KEY],
    ["MEME_SURGERY_SKILL_SECRET", env.MEME_SURGERY_SKILL_SECRET],
  ];
  const missing = required
    .filter(([, value]) => !value)
    .map(([key]) => key);

  const hasSupabaseAdmin = Boolean(
    env.NEXT_PUBLIC_SUPABASE_URL &&
      env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      env.SUPABASE_ADMIN_KEY,
  );
  // The hosted review build intentionally runs without production credentials.
  // This keeps the redesigned workflow testable while making no persistence claim.
  const isMemoryFallback = !hasSupabaseAdmin;

  if (isMemoryFallback && !warned) {
    warned = true;
    console.warn(
      [
        "Using in-memory Skill Alpha store. Do not deploy this mode.",
        `Missing env vars: ${missing.join(", ")}.`,
      ].join(" "),
    );
  }

  return {
    missing,
    hasSupabaseAdmin,
    hasSkillSecret: Boolean(env.MEME_SURGERY_SKILL_SECRET),
    isMemoryFallback,
    serviceKeyName: env.serviceKeyName as SkillAlphaEnvStatus["serviceKeyName"],
  };
}

export function getSupabaseAdminKey() {
  validateSkillAlphaEnv();
  return process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY ?? null;
}

export function getSkillAlphaSecret() {
  validateSkillAlphaEnv();
  return process.env.MEME_SURGERY_SKILL_SECRET ?? DEV_SKILL_SECRET;
}
