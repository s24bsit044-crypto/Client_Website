import Storefront from '@/components/Storefront';
import { supabasePublic } from '@/lib/supabase/server';
import { DEMO_PRODUCTS, DEMO_SETTINGS } from '@/lib/demo';

export const dynamic = 'force-dynamic'; // always show latest products & contact info

export default async function Home() {
  const sb = supabasePublic();
  if (!sb) {
    return <Storefront settings={DEMO_SETTINGS} products={DEMO_PRODUCTS} previewMode />;
  }

  try {
    const [{ data: settings }, { data: products }] = await Promise.all([
      sb.from('settings').select('*').eq('id', 1).single(),
      sb.from('products').select('*').order('created_at', { ascending: false }),
    ]);
    return <Storefront settings={settings || {}} products={products || []} />;
  } catch {
    return <Storefront settings={{}} products={[]} />;
  }
}
