import { useState } from 'react';
import Sidebar from './components/Sidebar.jsx';

// Shell for step 1: the sidebar and a placeholder for the selected page.
// No other modules are linked yet.
const ROLES = ['admin', 'sales', 'warehouse', 'accountant'];

export default function App() {
  const [selected, setSelected] = useState(null);
  // Temporary role picker for testing. Replace with the signed-in user's role after login.
  const [role, setRole] = useState('admin');

  return (
    <div className="flex min-h-screen">
      <div className="fixed bottom-3 right-3 z-50 rounded-md border border-slate-200 bg-white p-2 text-xs shadow">
        Role:{' '}
        <select value={role} onChange={(e) => setRole(e.target.value)} className="ml-1 rounded border border-slate-300 px-1 py-0.5">
          {ROLES.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
      </div>
      <Sidebar key={role} role={role} onSelect={setSelected} />
      <main className="flex-1 p-6">
        <div className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-600">
          {selected ? (
            <>
              Selected: <span className="font-semibold text-slate-900">{selected.group} / {selected.item}</span>
            </>
          ) : (
            'Select a menu item.'
          )}
        </div>
      </main>
    </div>
  );
}
