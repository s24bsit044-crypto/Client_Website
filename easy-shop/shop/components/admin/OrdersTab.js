'use client';
import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { DEMO_ORDERS } from '@/lib/demo';
import { money } from '@/lib/format';

const STATUSES = ['Pending', 'Confirmed', 'Delivered'];
const COLORS = {
  Pending: 'bg-amber-50 text-amber-700',
  Confirmed: 'bg-sky-50 text-sky-700',
  Delivered: 'bg-teal-50 text-teal-700',
};

export default function OrdersTab() {
  const sb = supabaseBrowser();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!sb) {
      setOrders((prev) => (prev.length ? prev : DEMO_ORDERS));
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data } = await sb.from('orders').select('*').order('created_at', { ascending: false });
    setOrders(data || []);
    setLoading(false);
  }, []); // eslint-disable-line

  useEffect(() => { load(); }, [load]);

  async function setStatus(id, status) {
    setOrders((o) => o.map((x) => (x.id === id ? { ...x, status } : x)));
    if (!sb) return;
    const { error } = await sb.from('orders').update({ status }).eq('id', id);
    if (error) load();
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-xl font-bold">Orders ({orders.length})</h2>
        <button onClick={load} className="btn-ghost">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              {['Order ID', 'Customer', 'Phone', 'Address', 'Product', 'Qty', 'Total', 'Status'].map((h) => (
                <th key={h} className="px-4 py-3 font-semibold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.length === 0 && (
              <tr><td colSpan={8} className="p-8 text-center text-slate-500">No orders yet.</td></tr>
            )}
            {orders.map((o) => (
              <tr key={o.id} className="align-top">
                <td className="px-4 py-3">
                  <p className="font-semibold">ORD-{o.order_number}</p>
                  <p className="text-xs text-slate-400">{new Date(o.created_at).toLocaleDateString()}</p>
                </td>
                <td className="px-4 py-3">{o.customer_name}</td>
                <td className="px-4 py-3"><a href={`tel:${o.phone}`} className="text-teal-700 hover:underline">{o.phone}</a></td>
                <td className="max-w-[220px] px-4 py-3 text-slate-600">{o.address}</td>
                <td className="px-4 py-3">{o.product_name}</td>
                <td className="px-4 py-3">{o.quantity}</td>
                <td className="px-4 py-3 font-semibold">{money(o.total)}</td>
                <td className="px-4 py-3">
                  <select
                    value={o.status}
                    onChange={(e) => setStatus(o.id, e.target.value)}
                    className={`rounded-lg border-0 px-2 py-1.5 text-xs font-semibold ${COLORS[o.status]}`}
                  >
                    {STATUSES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
