import { useEffect, useState } from 'react';
import { navigation } from '../config/navigation';

// ERP Lite sidebar.
// - On desktop (md and up): a fixed left sidebar that can collapse to a narrow rail.
// - On phones: a drawer, opened from the bottom bar's "More" button.
// App owns the selection, the role and the drawer state. This component only reports changes.

const COLLAPSE_KEY = 'erplite.sidebar.collapsed';

export default function Sidebar({ role = 'admin', selected, onSelect, mobileOpen = false, onMobileClose }) {
  const [openGroup, setOpenGroup] = useState(selected.group);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [tip, setTip] = useState(null);

  // Keep the open group in line with the selection (for example when the bottom bar is used)
  useEffect(() => {
    setOpenGroup(selected.group);
  }, [selected.group]);

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0');
    } catch {
      /* storage can be blocked; the sidebar still works */
    }
  }, [collapsed]);

  const groups = navigation.filter((g) => g.roles.includes(role));

  function clickGroup(group) {
    if (collapsed) {
      onSelect({ group: group.id, item: group.items[0].id });
      setOpenGroup(group.id);
      onMobileClose?.();
      return;
    }
    setOpenGroup((cur) => (cur === group.id && group.items.length > 1 ? null : group.id));
    if (selected.group !== group.id) {
      onSelect({ group: group.id, item: group.items[0].id });
    }
    if (group.items.length === 1) onMobileClose?.();
  }

  function pickItem(groupId, itemId) {
    onSelect({ group: groupId, item: itemId });
    setOpenGroup(groupId);
    onMobileClose?.();
  }

  // On phones the drawer always shows labels. Collapsing applies only to desktop.
  const hideOnRail = collapsed ? 'md:hidden' : '';

  return (
    <>
      {mobileOpen && (
        <div className="fixed inset-0 z-30 bg-black/35 md:hidden" onClick={onMobileClose} aria-hidden="true" />
      )}

      <aside
        aria-label="Main navigation"
        className={[
          'fixed inset-y-0 left-0 z-40 flex h-screen flex-col justify-between border-r border-slate-200 bg-white transition-all duration-200',
          collapsed ? 'w-52 md:w-14' : 'w-52',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
          'md:sticky md:top-0 md:translate-x-0',
        ].join(' ')}
      >
        <div>
          <div className="flex h-12 items-center justify-between border-b border-slate-200 px-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md bg-indigo-600 text-xs text-white">
                ◆
              </div>
              <div className={['min-w-0', hideOnRail].join(' ')}>
                <div className="truncate text-[13px] font-bold text-slate-900">ERP Lite</div>
                <div className="truncate text-[10px] text-slate-400">Commercial ERP</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setCollapsed((c) => !c);
                setTip(null);
              }}
              aria-label="Collapse or expand sidebar"
              aria-pressed={collapsed}
              className="hidden h-6 w-6 flex-shrink-0 items-center justify-center rounded border border-slate-200 text-xs text-slate-600 hover:text-indigo-600 md:flex"
            >
              {collapsed ? '»' : '«'}
            </button>
          </div>

          <nav className="flex flex-col gap-0.5 p-1.5">
            {groups.map((group) => {
              const isActive = selected.group === group.id;
              const isOpen = openGroup === group.id;
              const multi = group.items.length > 1;
              return (
                <div key={group.id}>
                  <button
                    type="button"
                    onClick={() => clickGroup(group)}
                    onMouseEnter={(e) =>
                      collapsed && setTip({ text: group.label, rect: e.currentTarget.getBoundingClientRect() })
                    }
                    onMouseLeave={() => setTip(null)}
                    aria-expanded={multi ? isOpen : undefined}
                    title={group.label}
                    className={[
                      'flex w-full items-center justify-between gap-1.5 rounded-md px-2.5 py-2 text-left text-xs font-medium',
                      isActive ? 'bg-indigo-50 font-semibold text-indigo-600' : 'text-slate-700 hover:bg-slate-100',
                    ].join(' ')}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span className={collapsed ? 'md:hidden' : 'truncate'}>{group.label}</span>
                      {collapsed && <span className="hidden truncate md:inline">{group.label.charAt(0)}</span>}
                    </span>
                    {multi && (
                      <span className={[isOpen ? 'text-indigo-600' : 'text-slate-400', hideOnRail].join(' ')}>
                        {isOpen ? '▾' : '▸'}
                      </span>
                    )}
                  </button>

                  {multi && isOpen && (
                    <div
                      className={['ml-2.5 mt-0.5 flex flex-col gap-0.5 border-l border-slate-200 pl-2', hideOnRail].join(' ')}
                    >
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
                              'flex w-full items-center gap-1.5 rounded px-2 py-1.5 text-left text-[12px]',
                              on ? 'bg-indigo-50 font-semibold text-indigo-600' : 'text-slate-600 hover:bg-slate-100',
                            ].join(' ')}
                          >
                            <span
                              className={['h-1 w-1 flex-shrink-0 rounded-full', on ? 'bg-indigo-600' : 'bg-slate-300'].join(' ')}
                            />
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
          className="pointer-events-none fixed z-50 hidden -translate-y-1/2 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-xs font-semibold text-white md:block"
          style={{ left: tip.rect.right + 10, top: tip.rect.top + tip.rect.height / 2 }}
        >
          {tip.text}
        </div>
      )}
    </>
  );
}
