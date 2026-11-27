'use client';
import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, ImagePlus, X, Loader2 } from 'lucide-react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { DEMO_PRODUCTS } from '@/lib/demo';
import { money } from '@/lib/format';

const EMPTY = { name: '', price: '', description: '', in_stock: true, image_url: '' };

export default function ProductsTab() {
  const sb = supabaseBrowser();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(null); // null = closed
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    if (!sb) {
      setItems((prev) => (prev.length ? prev : DEMO_PRODUCTS));
      return;
    }
    const { data } = await sb.from('products').select('*').order('created_at', { ascending: false });
    setItems(data || []);
  }, []); // eslint-disable-line

  useEffect(() => { load(); }, [load]);

  const close = () => { setForm(null); setFile(null); setMsg(''); };

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    try {
      if (!sb) {
        const image_url = file ? URL.createObjectURL(file) : form.image_url;
        const row = {
          id: form.id || `demo-${Date.now()}`,
          name: form.name,
          price: Number(form.price),
          description: form.description,
          in_stock: form.in_stock,
          image_url,
        };
        setItems((prev) => (form.id ? prev.map((x) => (x.id === form.id ? row : x)) : [row, ...prev]));
        close();
        return;
      }
      let image_url = form.image_url;
      if (file) {
        const path = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.]/g, '_')}`;
        const { error } = await sb.storage.from('product-images').upload(path, file);
        if (error) throw error;
        image_url = sb.storage.from('product-images').getPublicUrl(path).data.publicUrl;
      }
      const row = {
        name: form.name,
        price: Number(form.price),
        description: form.description,
        in_stock: form.in_stock,
        image_url,
      };
      const { error } = form.id
        ? await sb.from('products').update(row).eq('id', form.id)
        : await sb.from('products').insert(row);
      if (error) throw error;
      close();
      load();
    } catch (err) {
      setMsg(err.message || 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  async function toggleStock(p) {
    if (!sb) {
      setItems((prev) => prev.map((x) => (x.id === p.id ? { ...x, in_stock: !x.in_stock } : x)));
      return;
    }
    await sb.from('products').update({ in_stock: !p.in_stock }).eq('id', p.id);
    load();
  }

  async function remove(p) {
    if (!confirm(`Delete “${p.name}”? This cannot be undone.`)) return;
    if (!sb) {
      setItems((prev) => prev.filter((x) => x.id !== p.id));
      return;
    }
    await sb.from('products').delete().eq('id', p.id);
    load();
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-xl font-bold">Products ({items.length})</h2>
        <button onClick={() => setForm(EMPTY)} className="btn-primary"><Plus className="h-4 w-4" /> Add product</button>
      </div>

      <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {items.length === 0 && <p className="p-8 text-center text-slate-500">No products yet. Add your first one.</p>}
        {items.map((p) => (
          <div key={p.id} className="flex flex-wrap items-center gap-4 p-4">
            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100">
              {p.image_url && <img src={p.image_url} alt="" className="h-full w-full object-cover" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{p.name}</p>
              <p className="text-sm font-medium text-teal-700">{money(p.price)}</p>
            </div>
            <button
              onClick={() => toggleStock(p)}
              className={`rounded-full px-3 py-1 text-xs font-semibold ${p.in_stock ? 'bg-teal-50 text-teal-700' : 'bg-slate-200 text-slate-600'}`}
            >
              {p.in_stock ? 'In stock' : 'Out of stock'}
            </button>
            <button onClick={() => setForm(p)} className="btn-ghost !px-3" aria-label="Edit"><Pencil className="h-4 w-4" /></button>
            <button onClick={() => remove(p)} className="btn-danger !px-3" aria-label="Delete"><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
      </div>

      {form && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={save} className="max-h-[92vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl bg-white p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">{form.id ? 'Edit product' : 'Add product'}</h3>
              <button type="button" onClick={close} aria-label="Close"><X className="h-5 w-5" /></button>
            </div>

            <div>
              <label className="label">Name</label>
              <input required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="label">Price</label>
              <input required type="number" min="0" step="0.01" className="input" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
            </div>
            <div>
              <label className="label">Description</label>
              <textarea rows={4} className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div>
              <label className="label">Image</label>
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-slate-300 p-3 hover:bg-slate-50">
                {file || form.image_url ? (
                  <img src={file ? URL.createObjectURL(file) : form.image_url} alt="" className="h-16 w-16 rounded-lg object-cover" />
                ) : (
                  <ImagePlus className="h-8 w-8 text-slate-400" />
                )}
                <span className="text-sm text-slate-600">{file ? file.name : 'Click to upload an image'}</span>
                <input type="file" accept="image/*" className="hidden" onChange={(e) => setFile(e.target.files?.[0] || null)} />
              </label>
            </div>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" className="h-4 w-4 accent-teal-600" checked={form.in_stock} onChange={(e) => setForm({ ...form, in_stock: e.target.checked })} />
              In stock
            </label>

            {msg && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{msg}</p>}

            <div className="flex justify-end gap-2">
              <button type="button" onClick={close} className="btn-ghost">Cancel</button>
              <button disabled={busy} className="btn-primary">
                {busy && <Loader2 className="h-4 w-4 animate-spin" />} Save product
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
