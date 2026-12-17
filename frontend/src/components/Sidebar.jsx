import { useEffect, useState } from 'react';
import { navigation, DEFAULT_SELECTION } from '../config/navigation';

// Sidebar for ERP Lite. Same behaviour as sidebar.html:
// - one group open at a time, sub-items under each group
// - collapses to an icon rail with a tooltip on hover
// - on phones it opens as a drawer from the ☰ button
// - remembers the selection and collapsed state in localStorage
// It only reports the selection through onSelect. It does not route to other pages.
// Groups are shown only if the user's role (prop `role`) is in the group's roles list.

const STORAGE_KEY = 'erplite.sidebar.v1';

function loadState() {
  try {
    const s = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (!s) return null;
    return s;
  } catch {
    return null;
  }
}

export default function Sidebar({ role = 'admin', onSelect }) {
  const saved = loadState();
  const [selected, setSelected] = useState(
    saved?.group && saved?.item ? { group: saved.group, item: saved.item } : DEFAULT_SELECTION
  );
  const [openGroup, setOpenGroup] = useState(saved?.open ?? DEFAULT_SELECTION.group);
  const [collapsed, setCollapsed] = useState(!!saved?.collapsed);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [tip, setTip] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ group: selected.group, item: selected.item, open: openGroup, collapsed })
      );
    } catch {
      /* storage can be blocked; the sidebar still works */
    }
  }, [selected, openGroup, collapsed]);

  useEffect(() => {
    onSelect?.(selected);
  }, [selected, onSelect]);

  function clickGroup(group) {
    if (collapsed) {
      setSelected({ group: group.id, item: group.items[0].id });
      setOpenGroup(group.id);
    } else {
      setOpenGroup((cur) => (cur === group.id && group.items.length > 1 ? null : group.id));
      if (selected.group !== group.id) {
        setSelected({ group: group.id, item: group.items[0].id });
      }
    }
    setMobileOpen(false);
  }

  function pickItem(group, item) {
    setSelected({ group, item });
    setOpenGroup(group);
    setMobileOpen(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        className="fixed left-2 top-2 z-40 flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 md:hidden"
        aria-label="Open menu"
      >
        ☰
      </button>

      {mobileOpen && (
        <div className="fixed inset-0 z-30 bg-black/35 md:hidden" onClick={() => setMobileOpen(false)} aria-hidden="true" />
      )}

      <aside
        aria-label="Main navigation"
        className={[
          'fixed inset-y-0 left-0 z-40 flex h-screen flex-col justify-between border-r border-slate-200 bg-white transition-all duration-200',
          collapsed ? 'w-14' : 'w-52',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
          'md:sticky md:top-0 md:translate-x-0',
        ].join(' ')}
      >
        <div>
          <div className="flex h-11 items-center justify-between border-b border-slate-200 px-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md bg-indigo-600 text-xs text-white">
                ◆
              </div>
              {!collapsed && (
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-bold text-slate-900">ERP Lite</div>
                  <div className="truncate text-[9.5px] text-slate-400">Commercial ERP</div>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setCollapsed((c) => !c);
                setTip(null);
              }}
              aria-label="Collapse or expand sidebar"
              aria-pressed={collapsed}
              className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded border border-slate-200 text-xs text-slate-600 hover:text-indigo-600"
            >
              {collapsed ? '»' : '«'}
            </button>
          </div>

          <nav className="flex flex-col gap-0.5 p-1.5">
            {navigation.filter((group) => group.roles.includes(role)).map((group) => {
              const isActive = selected.group === group.id;
              const isOpen = openGroup === group.id;
              const multi = group.items.length > 1;
              return (
                <div key={group.id}>
                  <button
                    type="button"
                    onClick={() => clickGroup(group)}
                    onMouseEnter={(e) => collapsed && setTip({ text: group.label, rect: e.currentTarget.getBoundingClientRect() })}
                    onMouseLeave={() => setTip(null)}
                    aria-expanded={multi ? isOpen : undefined}
                    title={group.label}
                    className={[
                      'flex w-full items-center justify-between gap-1.5 rounded-md px-2.5 py-1.5 text-left text-xs font-medium',
                      isActive ? 'bg-indigo-50 font-semibold text-indigo-600' : 'text-slate-700 hover:bg-slate-100',
                    ].join(' ')}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="truncate">{collapsed ? group.label.charAt(0) : group.label}</span>
                    </span>
                    {multi && !collapsed && (
                      <span className={isOpen ? 'text-indigo-600' : 'text-slate-400'}>{isOpen ? '▾' : '▸'}</span>
                    )}
                  </button>

                  {multi && !collapsed && isOpen && (
                    <div className="ml-2.5 mt-0.5 flex flex-col gap-0.5 border-l border-slate-200 pl-2">
                      {group.items.map((item) => {
                        const on = isActive && selected.item === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => pickItem(group.id, item.id)}
                            aria-current={on ? 'page' : undefined}
                            title={item.label}
                            className={[
                              'flex w-full items-center gap-1.5 truncate rounded px-2 py-1 text-left text-[11.5px]',
                              on ? 'bg-indigo-50 font-semibold text-indigo-600' : 'text-slate-600 hover:bg-slate-100',
                            ].join(' ')}
                          >
                            <span className={['h-1 w-1 flex-shrink-0 rounded-full', on ? 'bg-indigo-600' : 'bg-slate-300'].join(' ')} />
                            <span className="truncate">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </div>
      </aside>

      {tip && (
        <div
          role="tooltip"
          className="pointer-events-none fixed z-50 -translate-y-1/2 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-xs font-semibold text-white"
          style={{ left: tip.rect.right + 10, top: tip.rect.top + tip.rect.height / 2 }}
        >
          {tip.text}
        </div>
      )}
    </>
  );
}
