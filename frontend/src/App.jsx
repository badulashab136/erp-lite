import { useState } from 'react';
import Sidebar from './components/Sidebar.jsx';

// Shell for step 1: the sidebar and a placeholder for the selected page.
// No other modules are linked yet.
export default function App() {
  const [selected, setSelected] = useState(null);

  return (
    <div className="flex min-h-screen">
      <Sidebar onSelect={setSelected} />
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
