'use client';
import { useEffect, useState } from 'react';
import { Loader2, Check } from 'lucide-react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { DEMO_SETTINGS } from '@/lib/demo';

export default function SettingsTab() {
  const sb = supabaseBrowser();
  const [s, setS] = useState({ business_name: '', phone: '', whatsapp: '' });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (!sb) {
      setS(DEMO_SETTINGS);
      return;
    }
    sb.from('settings').select('*').eq('id', 1).single().then(({ data }) => data && setS(data));
  }, []); // eslint-disable-line

  async function save(e) {
    e.preventDefault();
    if (!sb) {
      setMsg('Saved');
      return;
    }
    setBusy(true);
    setMsg('');
    const { error } = await sb.from('settings').upsert({
      id: 1,
      business_name: s.business_name,
      phone: s.phone,
      whatsapp: s.whatsapp,
      updated_at: new Date().toISOString(),
    });
    setBusy(false);
    setMsg(error ? error.message : 'Saved');
  }

  return (
    <form onSubmit={save} className="max-w-lg space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="text-xl font-bold">Store settings</h2>
      <div>
        <label className="label">Business name</label>
        <input required className="input" value={s.business_name} onChange={(e) => setS({ ...s, business_name: e.target.value })} />
      </div>
      <div>
        <label className="label">Phone number</label>
        <input className="input" placeholder="+92 300 1234567" value={s.phone} onChange={(e) => setS({ ...s, phone: e.target.value })} />
      </div>
      <div>
        <label className="label">WhatsApp number</label>
        <input className="input" placeholder="923001234567 (country code, no +)" value={s.whatsapp} onChange={(e) => setS({ ...s, whatsapp: e.target.value })} />
      </div>
      <div className="flex items-center gap-3">
        <button disabled={busy} className="btn-primary">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Save settings
        </button>
        {msg && (
          <span className={`flex items-center gap-1 text-sm ${msg === 'Saved' ? 'text-teal-700' : 'text-red-600'}`}>
            {msg === 'Saved' && <Check className="h-4 w-4" />} {msg}
          </span>
        )}
      </div>
    </form>
  );
}
