import { redirect } from 'next/navigation';
import AdminDashboard from '@/components/admin/AdminDashboard';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { supabaseServer } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  if (isSupabaseConfigured()) {
    const sb = supabaseServer();
    const { data: { user } } = await sb.auth.getUser();
    if (!user) redirect('/admin/login');
  }
  return <AdminDashboard />;
}
