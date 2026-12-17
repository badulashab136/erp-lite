import { useEffect, useState } from 'react';
import Sidebar from './components/Sidebar.jsx';
import BottomNav from './components/BottomNav.jsx';
import Home from './pages/Home.jsx';
import Stock from './pages/Stock.jsx';
import { DEFAULT_SELECTION } from './config/navigation';

const ROLES = ['admin', 'sales', 'warehouse', 'accountant'];
const SELECTION_KEY = 'erplite.selection.v1';

// Pages built so far. Every other menu item shows a placeholder.
const PAGES = {
  'dashboard/executive-overview': Home,
  'inventory/stock-items': Stock,
};

function loadSelection() {
  try {
    const s = JSON.parse(localStorage.getItem(SELECTION_KEY) || 'null');
    if (s?.group && s?.item) return s;
  } catch {
    /* fall through to the default */
  }
  return DEFAULT_SELECTION;
}

// Shell: desktop sidebar on wide screens, bottom bar + "More" drawer on phones.
export default function App() {
  const [selected, setSelected] = useState(loadSelection);
  const [role, setRole] = useState('admin'); // temporary picker until login exists
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(SELECTION_KEY, JSON.stringify(selected));
    } catch {
      /* storage can be blocked */
    }
  }, [selected]);

  const key = `${selected.group}/${selected.item}`;
  const Page = PAGES[key];
  const title = Page ? key.split('/')[1].replace(/-/g, ' ') : null;

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar
        role={role}
        selected={selected}
        onSelect={setSelected}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />

      <div className="fixed right-2 top-2 z-50 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs shadow">
        Role:{' '}
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="ml-1 rounded border border-slate-300 px-1 py-0.5"
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>

      <main className="flex-1 p-4 pb-24 pt-14 md:p-6 md:pb-6 md:pt-6">
        <h1 className="mb-3 text-base font-semibold capitalize text-slate-900">
          {title || `${selected.group} / ${selected.item}`}
        </h1>
        {Page ? (
          <Page />
        ) : (
          <div className="rounded-lg border border-slate-200 bg-white p-5 text-sm text-slate-500">
            This page is not built yet.
          </div>
        )}
      </main>

      <BottomNav role={role} selected={selected} onSelect={setSelected} onMore={() => setMobileOpen(true)} />
    </div>
  );
}
