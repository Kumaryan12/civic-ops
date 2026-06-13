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

export function isSupabaseBrowserConfigured() {
  return Boolean(
    isUsableEnvValue(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
      isUsableEnvValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );
}

export function createSupabaseBrowserClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Supabase browser client is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY."
    );
  }

  return createClient(supabaseUrl, supabaseAnonKey);
}
