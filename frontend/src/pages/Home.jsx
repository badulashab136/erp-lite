import { useEffect, useState } from 'react';
import { supabase, supabaseReady } from '../lib/supabase';

// Home: the key numbers at a glance. Each figure comes from one query.
// Row-level security limits these results to the signed-in user's company.

export default function Home() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!supabaseReady) return;
    (async () => {
      const today = new Date().toISOString().slice(0, 10);
      const [products, invoices, todays] = await Promise.all([
        supabase.from('products').select('id', { count: 'exact', head: true }).eq('is_active', true),
        supabase.from('invoices').select('id', { count: 'exact', head: true }).in('status', ['issued', 'partially_paid']),
        supabase.from('invoices').select('grand_total').eq('invoice_date', today).neq('status', 'void'),
      ]);
      const failed = products.error || invoices.error || todays.error;
      if (failed) {
        setError(failed.message);
        return;
      }
      const todaySales = (todays.data || []).reduce((sum, r) => sum + Number(r.grand_total), 0);
      setStats({
        products: products.count ?? 0,
        openInvoices: invoices.count ?? 0,
        todaySales,
      });
    })();
  }, []);

  if (!supabaseReady) {
    return <Notice>Supabase is not configured. Add the URL and key to frontend/.env.local.</Notice>;
  }
  if (error) return <Notice tone="error">{error}</Notice>;
  if (!stats) return <Notice>Loading…</Notice>;

  return (
    <section className="grid grid-cols-2 gap-3 md:grid-cols-3">
      <Card label="Today's sales" value={stats.todaySales.toLocaleString('en-US', { minimumFractionDigits: 2 })} unit="SAR" />
      <Card label="Open invoices" value={stats.openInvoices} />
      <Card label="Active products" value={stats.products} />
    </section>
  );
}

function Card({ label, value, unit }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="mt-1 text-xl font-bold tabular-nums text-slate-900">
        {value}
        {unit && <span className="ml-1 text-xs font-medium text-slate-500">{unit}</span>}
      </div>
    </div>
  );
}

function Notice({ children, tone }) {
  return (
    <div
      className={[
        'rounded-lg border p-3 text-sm',
        tone === 'error' ? 'border-red-200 bg-red-50 text-red-700' : 'border-slate-200 bg-white text-slate-600',
      ].join(' ')}
    >
      {children}
    </div>
  );
}
