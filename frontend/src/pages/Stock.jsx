import { useEffect, useState } from 'react';
import { supabase, supabaseReady } from '../lib/supabase';

// Stock list: products with their on-hand quantity.
// On-hand = sum of qty_change in stock_movements for each product.
// Low stock = on-hand at or below the product's reorder level.

export default function Stock() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!supabaseReady) {
      setLoading(false);
      return;
    }
    (async () => {
      const [prodRes, moveRes] = await Promise.all([
        supabase.from('products').select('id, sku, name, product_type, unit, reorder_level').eq('is_active', true).order('name'),
        supabase.from('stock_movements').select('product_id, qty_change'),
      ]);
      if (prodRes.error || moveRes.error) {
        setError((prodRes.error || moveRes.error).message);
        setLoading(false);
        return;
      }
      const onHand = {};
      for (const m of moveRes.data) {
        onHand[m.product_id] = (onHand[m.product_id] || 0) + Number(m.qty_change);
      }
      setRows(prodRes.data.map((p) => ({ ...p, on_hand: onHand[p.id] || 0 })));
      setLoading(false);
    })();
  }, []);

  const q = query.trim().toLowerCase();
  const shown = rows.filter((r) => !q || r.sku.toLowerCase().includes(q) || r.name.toLowerCase().includes(q));

  return (
    <section className="space-y-3">
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search SKU or name"
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm md:max-w-sm"
      />

      {!supabaseReady && <Notice>Supabase is not configured. Add the URL and key to frontend/.env.local.</Notice>}
      {error && <Notice tone="error">{error}</Notice>}
      {loading && supabaseReady && <Notice>Loading stock…</Notice>}

      {/* Phones: cards */}
      <ul className="space-y-2 md:hidden">
        {shown.map((r) => (
          <li key={r.id} className="rounded-lg border border-slate-200 bg-white p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-mono text-[11px] text-slate-500">{r.sku}</div>
                <div className="truncate text-sm font-semibold text-slate-900">{r.name}</div>
                <div className="text-[11px] text-slate-500">{r.product_type.replace('_', ' ')}</div>
              </div>
              <StockBadge row={r} />
            </div>
          </li>
        ))}
      </ul>

      {/* Desktop: table */}
      <div className="hidden overflow-hidden rounded-lg border border-slate-200 bg-white md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-2 font-medium">SKU</th>
              <th className="px-4 py-2 font-medium">Name</th>
              <th className="px-4 py-2 font-medium">Type</th>
              <th className="px-4 py-2 text-right font-medium">On hand</th>
              <th className="px-4 py-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {shown.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-2 font-mono text-xs text-slate-500">{r.sku}</td>
                <td className="px-4 py-2 text-slate-900">{r.name}</td>
                <td className="px-4 py-2 text-slate-600">{r.product_type.replace('_', ' ')}</td>
                <td className="px-4 py-2 text-right tabular-nums">
                  {r.on_hand} {r.unit}
                </td>
                <td className="px-4 py-2">
                  <StockBadge row={r} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!loading && supabaseReady && !error && shown.length === 0 && (
        <Notice>No products found. Sign in to see your company's stock.</Notice>
      )}
    </section>
  );
}

function StockBadge({ row }) {
  const low = row.on_hand <= Number(row.reorder_level);
  return (
    <span
      className={[
        'inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
        low ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700',
      ].join(' ')}
    >
      {low ? 'Low' : 'OK'} · {row.on_hand}
    </span>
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
