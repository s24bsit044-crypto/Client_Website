'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Package, ClipboardList, Settings, LogOut } from 'lucide-react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import ProductsTab from './ProductsTab';
import OrdersTab from './OrdersTab';
import SettingsTab from './SettingsTab';

const TABS = [
  { id: 'products', label: 'Products', icon: Package },
  { id: 'orders', label: 'Orders', icon: ClipboardList },
  { id: 'settings', label: 'Store settings', icon: Settings },
];

export default function AdminDashboard() {
  const router = useRouter();
  const configured = isSupabaseConfigured();
  const [tab, setTab] = useState('orders');

  async function logout() {
    if (configured) {
      await supabaseBrowser()?.auth.signOut();
    }
    router.replace('/admin/login');
    router.refresh();
  }

  return (
    <div className="min-h-screen">
      {!configured && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs text-amber-900 sm:text-sm">
          <strong>Preview mode:</strong> Changes here are local demo state only. Add your Supabase keys in{' '}
          <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">.env.local</code> and restart for live data.
        </div>
      )}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <h1 className="text-lg font-bold text-teal-700">Store admin</h1>
          <div className="flex items-center gap-2">
            <a href="/" className="btn-ghost">View store</a>
            <button onClick={logout} className="btn-ghost"><LogOut className="h-4 w-4" /> Log out</button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold ${
                tab === id ? 'border-teal-600 text-teal-700' : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        {tab === 'products' && <ProductsTab />}
        {tab === 'orders' && <OrdersTab />}
        {tab === 'settings' && <SettingsTab />}
      </main>
    </div>
  );
}
