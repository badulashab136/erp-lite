import { navigation } from '../config/navigation';

// Bottom bar for phones (hidden on desktop).
// Four quick tabs, then "More", which opens the full menu as a drawer.
// Tabs follow the same role rules as the sidebar.

const TABS = [
  { label: 'Home', group: 'dashboard', item: 'executive-overview' },
  { label: 'Stock', group: 'inventory', item: 'stock-items' },
  { label: 'Sales', group: 'sales', item: 'tax-invoices' },
  { label: 'Parties', group: 'masters', item: 'customers' },
];

export default function BottomNav({ role = 'admin', selected, onSelect, onMore }) {
  const allowed = (groupId) => navigation.find((g) => g.id === groupId)?.roles.includes(role);

  return (
    <nav
      aria-label="Main tabs"
      className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-stretch border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {TABS.filter((t) => allowed(t.group)).map((t) => {
        const on = selected.group === t.group;
        return (
          <button
            key={t.group}
            type="button"
            onClick={() => onSelect({ group: t.group, item: t.item })}
            aria-current={on ? 'page' : undefined}
            className={[
              'flex flex-1 items-center justify-center text-xs font-medium',
              on ? 'text-indigo-600' : 'text-slate-500',
            ].join(' ')}
          >
            {t.label}
          </button>
        );
      })}
      <button
        type="button"
        onClick={onMore}
        className="flex flex-1 items-center justify-center text-xs font-medium text-slate-500"
      >
        More
      </button>
    </nav>
  );
}
