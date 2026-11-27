'use client';
import { useMemo, useState } from 'react';
import { Search, Phone, MessageCircle, ArrowDown, PackageSearch } from 'lucide-react';
import ProductModal from './ProductModal';
import { money, digits } from '@/lib/format';

export default function Storefront({ settings, products, previewMode = false }) {
  const [q, setQ] = useState('');
  const [active, setActive] = useState(null);
  const name = settings.business_name || 'My Store';

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? products.filter((p) => p.name.toLowerCase().includes(s)) : products;
  }, [q, products]);

  const goShop = () =>
    document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <div className="min-h-screen">
      {previewMode && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs text-amber-900 sm:text-sm">
          <strong>Preview mode:</strong> Supabase is not configured yet. Add your{' '}
          <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
          <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in{' '}
          <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">.env.local</code> and restart the server.
        </div>
      )}
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
          <a href="/" className="text-xl font-bold tracking-tight text-teal-700">{name}</a>

          <div className="order-3 w-full sm:order-none sm:w-auto sm:flex-1 sm:px-6">
            <div className="relative mx-auto max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onFocus={goShop}
                placeholder="Search products"
                aria-label="Search products"
                className="input pl-9"
              />
            </div>
          </div>

          <div className="ml-auto flex items-center gap-2">
            {settings.phone && (
              <a href={`tel:${settings.phone}`} className="btn-ghost !px-3" aria-label="Call us">
                <Phone className="h-4 w-4 text-teal-600" />
                <span className="hidden md:inline">{settings.phone}</span>
              </a>
            )}
            {settings.whatsapp && (
              <a
                href={`https://wa.me/${digits(settings.whatsapp)}`}
                target="_blank" rel="noreferrer"
                className="btn-primary !px-3" aria-label="Chat on WhatsApp"
              >
                <MessageCircle className="h-4 w-4" />
                <span className="hidden sm:inline">WhatsApp</span>
              </a>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:py-24">
          <h1 className="max-w-2xl text-4xl font-bold leading-tight tracking-tight text-slate-900 sm:text-5xl">
            Quality products, delivered to your door.
          </h1>
          <p className="mt-4 max-w-xl text-lg text-slate-500">
            Pick what you like, fill in one short form, and pay when it arrives.
          </p>
          <button onClick={goShop} className="btn-primary mt-8 !px-6 !py-3 !text-base">
            Shop now <ArrowDown className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Products */}
      <main id="products" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12">
        <h2 className="mb-6 text-2xl font-bold text-slate-900">Products</h2>

        {list.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-slate-500">
            <PackageSearch className="h-8 w-8" />
            <p>{q ? `No products match “${q}”.` : 'No products yet. Please check back soon.'}</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
            {list.map((p) => (
              <article
                key={p.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white"
              >
                <button onClick={() => setActive(p)} className="relative block aspect-square bg-slate-100 text-left">
                  {p.image_url && (
                    <img src={p.image_url} alt={p.name} loading="lazy" className="h-full w-full object-cover" />
                  )}
                  {!p.in_stock && (
                    <span className="absolute left-2 top-2 rounded-full bg-slate-900 px-2.5 py-1 text-xs font-medium text-white">
                      Out of stock
                    </span>
                  )}
                </button>
                <div className="flex flex-1 flex-col gap-1 p-3 sm:p-4">
                  <h3 className="line-clamp-2 font-semibold text-slate-900">{p.name}</h3>
                  <p className="font-bold text-teal-700">{money(p.price)}</p>
                  <button
                    onClick={() => setActive(p)}
                    disabled={!p.in_stock}
                    className="btn-primary mt-auto !py-2 sm:mt-3"
                  >
                    {p.in_stock ? 'Buy now' : 'Sold out'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-8 text-center text-sm text-slate-500">
        © {new Date().getFullYear()} {name}. Cash on delivery available.
      </footer>

      {active && <ProductModal product={active} onClose={() => setActive(null)} />}
    </div>
  );
}
