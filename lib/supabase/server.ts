import { createClient } from "@supabase/supabase-js";

function isUsableEnvValue(value: string | undefined) {
  if (!value) return false;

  const normalized = value.trim();

  return (
    normalized.length > 0 &&
    !normalized.startsWith("your_") &&
    !normalized.includes("your_project")
  );
}

export function isSupabaseServerConfigured() {
  return Boolean(
    isUsableEnvValue(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
      isUsableEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY)
  );
}

export function createSupabaseServiceClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      "Supabase server client is not configured. Add NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
    );
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
