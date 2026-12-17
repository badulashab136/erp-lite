import { useEffect, useState } from 'react';
import Sidebar from './components/Sidebar.jsx';
import BottomNav from './components/BottomNav.jsx';
import Home from './pages/Home.jsx';
import Stock from './pages/Stock.jsx';
import Login from './pages/Login.jsx';
import { supabase, supabaseReady } from './lib/supabase';
import { DEFAULT_SELECTION } from './config/navigation';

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

// Shell with sign-in. Signed-out users see the login page.
// Signed-in users get their role and name from their profile row.
export default function App() {
  const [session, setSession] = useState(undefined); // undefined = still checking
  const [profile, setProfile] = useState(null);
  const [profileError, setProfileError] = useState('');
  const [selected, setSelected] = useState(loadSelection);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Track the Supabase session
  useEffect(() => {
    if (!supabaseReady) {
      setSession(null);
      return;
    }
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  // Load the profile (role, name) for the signed-in user
  useEffect(() => {
    if (!session) {
      setProfile(null);
      setProfileError('');
      return;
    }
    (async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('name, role, company_id, is_active')
        .eq('id', session.user.id)
        .single();
      if (error || !data) {
        setProfileError('This account has no ERP profile yet. Ask an admin to add it.');
        return;
      }
      if (!data.is_active) {
        setProfileError('This account is disabled. Ask an admin.');
        return;
      }
      setProfile(data);
    })();
  }, [session]);

  useEffect(() => {
    try {
      localStorage.setItem(SELECTION_KEY, JSON.stringify(selected));
    } catch {
      /* storage can be blocked */
    }
  }, [selected]);

  if (session === undefined) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">Loading…</div>;
  }

  if (!supabaseReady) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="max-w-md rounded-lg border border-slate-200 bg-white p-5 text-sm text-slate-600">
          Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to frontend/.env.local.
        </div>
      </div>
    );
  }

  if (!session) return <Login />;

  if (profileError) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-4">
        <div className="max-w-md rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{profileError}</div>
        <button onClick={() => supabase.auth.signOut()} className="text-sm font-medium text-indigo-600 hover:underline">
          Sign out
        </button>
      </div>
    );
  }

  if (!profile) return <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">Loading…</div>;

  const role = profile.role;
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

      <div className="fixed right-2 top-2 z-50 flex items-center gap-2 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs shadow">
        <span className="max-w-[9rem] truncate text-slate-700">
          {profile.name} · {role}
        </span>
        <button onClick={() => supabase.auth.signOut()} className="font-medium text-indigo-600 hover:underline">
          Sign out
        </button>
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
