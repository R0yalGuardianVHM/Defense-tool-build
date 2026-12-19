import {
  LayoutDashboard,
  ClipboardEdit,
  Crown,
  Layers,
  Sliders,
  ListChecks,
  Shield,
  X,
} from 'lucide-react';
import { NavView } from '../types/defense';

interface SidebarProps {
  activeView: NavView;
  onSelectView: (view: NavView) => void;
  criticalCount: number;
  totalRecCount: number;
  keepLevel: number;
  archetypeLabel: string;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: NavView;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'quicksetup', label: 'Enter My Keep', icon: ClipboardEdit },
  { id: 'generals', label: 'Wall Generals', icon: Crown },
  { id: 'troops', label: 'Troop Layers', icon: Layers },
  { id: 'buffs', label: 'Buffs & Debuffs', icon: Sliders },
  { id: 'recommendations', label: 'Recommendations', icon: ListChecks },
];

export function Sidebar({
  activeView,
  onSelectView,
  criticalCount,
  totalRecCount,
  keepLevel,
  archetypeLabel,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const navContent = (
    <div className="flex flex-col h-full bg-[#11151b] border-r border-[#252b36]">
      <div className="flex items-center justify-between px-5 h-16 border-b border-[#252b36]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-md bg-[#c9a24b]/15 border border-[#c9a24b]/40 flex items-center justify-center text-[#c9a24b] shrink-0">
            <Shield className="w-4 h-4" />
          </div>
          <span className="font-display text-base font-bold tracking-wide text-[#f0f3f7] whitespace-nowrap truncate">
            Citadel Ward
          </span>
        </div>
        <button
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 rounded-md text-[#8b96a8] hover:text-[#f0f3f7] hover:bg-[#1b2029]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                onSelectView(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c9a24b] ${
                active
                  ? 'bg-[#c9a24b]/14 text-[#e9cb7e]'
                  : 'text-[#9aa5b6] hover:text-[#eef2f6] hover:bg-[#1b2029]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'recommendations' && totalRecCount > 0 && (
                <span
                  className={`font-mono text-xs tabular-nums ${
                    criticalCount > 0 ? 'text-[#e06c6c]' : 'text-[#c9a24b]'
                  }`}
                >
                  {totalRecCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="px-5 py-4 border-t border-[#252b36] text-xs text-[#8b96a8] space-y-1">
        <div className="flex items-center justify-between">
          <span>Active Keep</span>
          <span className="font-mono text-[#e8ecf2] tabular-nums">K{keepLevel}</span>
        </div>
        <div className="text-[#c9a24b] truncate">{archetypeLabel}</div>
        <div className="pt-2 text-[11px] text-[#6d7788]">
          Saved automatically in browser storage.
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0">
        {navContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-64 max-w-[82vw] h-full z-10">{navContent}</aside>
        </div>
      )}
    </>
  );
}
