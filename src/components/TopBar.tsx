import { Menu, MessageSquareText } from 'lucide-react';
import type { PageId } from '../types/security';
import { NAV_ITEMS } from './Sidebar';

interface TopBarProps {
  activePage: PageId;
  onOpenMobileMenu: () => void;
  onOpenAssistant: () => void;
}

export function TopBar({
  activePage,
  onOpenMobileMenu,
  onOpenAssistant,
}: TopBarProps) {
  const currentLabel = NAV_ITEMS.find((item) => item.id === activePage)?.label ?? 'Dashboard';

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-800/80 bg-[#060B14]/90 backdrop-blur-md px-4 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/80 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
          <span className="text-slate-400 hidden sm:inline whitespace-nowrap">Secure3 System</span>
          <span className="text-slate-600 hidden sm:inline" aria-hidden="true">
            /
          </span>
          <span className="font-medium text-slate-100 truncate">{currentLabel}</span>
        </nav>
      </div>

      <button
        type="button"
        onClick={onOpenAssistant}
        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#060B14]"
      >
        <MessageSquareText className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Security Assistant</span>
      </button>
    </header>
  );
}
