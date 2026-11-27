'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Loader2 } from 'lucide-react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { isSupabaseConfigured } from '@/lib/supabase/config';

export default function LoginPage() {
  const router = useRouter();
  const configured = isSupabaseConfigured();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function submit(e) {
    e.preventDefault();
    const sb = supabaseBrowser();
    if (!sb) {
      setErr('Supabase is not configured. Fill in .env.local and restart the server.');
      return;
    }
    setBusy(true);
    setErr('');
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) {
      setErr('Wrong email or password.');
      setBusy(false);
      return;
    }
    router.replace('/admin');
    router.refresh();
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-2xl border border-slate-200 bg-white p-8">
        <div className="flex items-center gap-2 text-teal-700">
          <Lock className="h-5 w-5" />
          <h1 className="text-xl font-bold">Admin login</h1>
        </div>
        {!configured && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
            <strong>Setup required:</strong> Add <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
            <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{' '}
            <code className="font-mono">.env.local</code>, run <code className="font-mono">supabase/schema.sql</code>,
            and restart the server.
          </div>
        )}
        <div>
          <label className="label" htmlFor="e">Email</label>
          <input id="e" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="p">Password</label>
          <input id="p" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="input" />
        </div>
        {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{err}</p>}
        <button disabled={busy || !configured} className="btn-primary w-full">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Log in
        </button>
        {!configured && (
          <a href="/admin" className="btn-ghost w-full">
            Preview Admin Dashboard
          </a>
        )}
      </form>
    </main>
  );
}
