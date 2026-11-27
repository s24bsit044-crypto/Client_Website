import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { getSupabaseConfig, isSupabaseConfigured } from './config';

// Public (anon/publishable) client for server-rendered storefront pages.
export const supabasePublic = () => {
  if (!isSupabaseConfigured()) return null;
  const { url, key } = getSupabaseConfig();
  return createClient(url, key, { auth: { persistSession: false } });
};

// Cookie-aware server client for authenticated Server Components & Route Handlers.
export const supabaseServer = () => {
  if (!isSupabaseConfigured()) return null;
  const { url, key } = getSupabaseConfig();
  const cookieStore = cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component where setting cookies is a no-op; middleware handles refresh.
        }
      },
    },
  });
};
