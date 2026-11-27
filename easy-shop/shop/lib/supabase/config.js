/**
 * Reads Supabase URL and public key (supports both publishable and legacy anon keys).
 * Direct process.env.NEXT_PUBLIC_* accesses allow Next.js to inline values on the client.
 */
export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || '';
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    '';
  return { url, key };
}

/**
 * Returns true only when real Supabase credentials are configured in .env.local.
 */
export function isSupabaseConfigured() {
  const { url, key } = getSupabaseConfig();
  if (!url || !key) return false;
  if (url.includes('YOUR-PROJECT-ID') || key.includes('YOUR-ANON-PUBLIC-KEY')) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
