'use client';
import { useEffect, useState } from 'react';
import { X, Minus, Plus, CheckCircle2, Loader2, Banknote } from 'lucide-react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { money } from '@/lib/format';

export default function ProductModal({ product, onClose }) {
  const [qty, setQty] = useState(1);
  const [f, setF] = useState({ name: '', phone: '', address: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [orderNo, setOrderNo] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    const sb = supabaseBrowser();
    if (!sb) {
      setBusy(false);
      setErr('Preview mode: configure your Supabase keys in .env.local to place real orders.');
      return;
    }
    const { data, error } = await sb.rpc('place_order', {
      p_product_id: product.id,
      p_quantity: qty,
      p_name: f.name,
      p_phone: f.phone,
      p_address: f.address,
    });
    setBusy(false);
    if (error) return setErr('We could not place your order. Please check your details and try again.');
    setOrderNo(data);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog" aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[94vh] w-full max-w-4xl overflow-y-auto rounded-t-3xl bg-white sm:rounded-3xl"
      >
        <button onClick={onClose} aria-label="Close" className="absolute right-3 top-3 z-10 rounded-full bg-white/90 p-2 shadow hover:bg-slate-100">
          <X className="h-5 w-5" />
        </button>

        {orderNo ? (
          <div className="flex flex-col items-center px-6 py-14 text-center">
            <CheckCircle2 className="h-16 w-16 text-teal-600" />
            <h2 className="mt-4 text-2xl font-bold text-slate-900">Order placed!</h2>
            <p className="mt-1 text-slate-500">Thank you, {f.name}. We will contact you soon to confirm.</p>
            <div className="mt-6 rounded-2xl bg-teal-50 px-8 py-4">
              <p className="text-sm text-teal-700">Your Order ID</p>
              <p className="text-3xl font-bold text-teal-800">ORD-{orderNo}</p>
            </div>
            <p className="mt-4 text-sm text-slate-500">
              {qty} × {product.name} — pay {money(product.price * qty)} on delivery.
            </p>
            <button onClick={onClose} className="btn-primary mt-8">Continue shopping</button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2">
            <div className="aspect-square bg-slate-100 md:aspect-auto md:min-h-[480px]">
              {product.image_url && (
                <img src={product.image_url} alt={product.name} className="h-full w-full object-cover" />
              )}
            </div>

            <form onSubmit={submit} className="flex flex-col gap-4 p-6">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">{product.name}</h2>
                <p className="mt-1 text-xl font-bold text-teal-700">{money(product.price)}</p>
                {product.description && (
                  <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">{product.description}</p>
                )}
              </div>

              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-2">
                <span className="text-sm font-medium text-slate-600">Quantity</span>
                <div className="flex items-center gap-3">
                  <button type="button" onClick={() => setQty(Math.max(1, qty - 1))} className="rounded-lg border border-slate-200 bg-white p-1.5" aria-label="Decrease">
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-6 text-center font-semibold">{qty}</span>
                  <button type="button" onClick={() => setQty(Math.min(99, qty + 1))} className="rounded-lg border border-slate-200 bg-white p-1.5" aria-label="Increase">
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {product.in_stock ? (
                <>
                  <div>
                    <label className="label" htmlFor="cn">Full name</label>
                    <input id="cn" required minLength={2} value={f.name} onChange={set('name')} className="input" />
                  </div>
                  <div>
                    <label className="label" htmlFor="cp">Phone number</label>
                    <input id="cp" required type="tel" minLength={5} value={f.phone} onChange={set('phone')} className="input" />
                  </div>
                  <div>
                    <label className="label" htmlFor="ca">Delivery address</label>
                    <textarea id="ca" required minLength={5} rows={2} value={f.address} onChange={set('address')} className="input" />
                  </div>

                  <div className="flex items-center gap-3 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm">
                    <Banknote className="h-5 w-5 text-teal-700" />
                    <div>
                      <p className="font-semibold text-teal-800">Cash on Delivery</p>
                      <p className="text-teal-700/80">Pay when your order arrives.</p>
                    </div>
                  </div>

                  {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{err}</p>}

                  <button disabled={busy} className="btn-primary !py-3 !text-base">
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    Order now · {money(product.price * qty)}
                  </button>
                </>
              ) : (
                <p className="rounded-xl bg-slate-100 px-4 py-3 text-center font-medium text-slate-600">
                  This product is currently out of stock.
                </p>
              )}
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
