import { createBrowserClient } from '@supabase/ssr';
import { getSupabaseConfig, isSupabaseConfigured } from './config';

export const supabaseBrowser = () => {
  if (!isSupabaseConfigured()) return null;
  const { url, key } = getSupabaseConfig();
  return createBrowserClient(url, key);
};
