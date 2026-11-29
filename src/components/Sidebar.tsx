import {
  BookOpen,
  FileLock2,
  Image as ImageIcon,
  Info,
  Keyboard,
  LayoutDashboard,
  Settings,
  Shield,
  X,
} from 'lucide-react';
import type { ComponentType } from 'react';
import type { PageId } from '../types/security';

interface NavItem {
  id: PageId;
  label: string;
  section: 'core' | 'reference';
  icon: ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', section: 'core', icon: LayoutDashboard },
  { id: 'text-encryption', label: 'Text Encryption', section: 'core', icon: FileLock2 },
  { id: 'image-encryption', label: 'Image Encryption', section: 'core', icon: ImageIcon },
  { id: 'keyboard-tester', label: 'Keyboard Tester', section: 'core', icon: Keyboard },
  { id: 'security-info', label: 'Security Information', section: 'reference', icon: BookOpen },
  { id: 'about', label: 'About Project', section: 'reference', icon: Info },
  { id: 'settings', label: 'Settings', section: 'reference', icon: Settings },
];

interface SidebarProps {
  activePage: PageId;
  onSelectPage: (page: PageId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activePage,
  onSelectPage,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const coreItems = NAV_ITEMS.filter((item) => item.section === 'core');
  const referenceItems = NAV_ITEMS.filter((item) => item.section === 'reference');

  const handleNavigate = (page: PageId) => {
    onSelectPage(page);
    onCloseMobile();
  };

  const renderNavContent = () => (
    <div className="flex h-full flex-col bg-[#080E1B] border-r border-slate-800/80">
      <div className="flex h-16 items-center justify-between px-5 border-b border-slate-800/80">
        <button
          type="button"
          onClick={() => handleNavigate('dashboard')}
          className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-md"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600/20 border border-blue-500/35 text-cyan-300">
            <Shield className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-semibold tracking-tight text-slate-50 text-[15px] whitespace-nowrap">
            Secure3 System
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800/80 hover:text-slate-100 transition-colors"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6" aria-label="Main navigation">
        <div>
          <p className="px-3 mb-2 text-xs font-medium text-slate-500">Security Workspace</p>
          <ul className="space-y-1">
            {coreItems.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                      isActive
                        ? 'bg-blue-600/18 text-cyan-200 border border-blue-500/30'
                        : 'text-slate-300 border border-transparent hover:bg-slate-800/60 hover:text-slate-50'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? 'text-cyan-400' : 'text-slate-400'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="pt-4 border-t border-slate-800/70">
          <p className="px-3 mb-2 text-xs font-medium text-slate-500">Documentation & Controls</p>
          <ul className="space-y-1">
            {referenceItems.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                      isActive
                        ? 'bg-blue-600/18 text-cyan-200 border border-blue-500/30'
                        : 'text-slate-300 border border-transparent hover:bg-slate-800/60 hover:text-slate-50'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? 'text-cyan-400' : 'text-slate-400'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      <div className="px-5 py-4 border-t border-slate-800/80 text-xs text-slate-400 leading-relaxed">
        <p className="font-medium text-slate-300">Local Browser Cryptography</p>
        <p className="mt-1 text-slate-500">
          AES-256-GCM · PBKDF2-SHA256. Passwords and files stay on your device.
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:fixed lg:inset-y-0 lg:left-0 z-30">
        {renderNavContent()}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="fixed inset-y-0 left-0 w-72 max-w-[85vw] z-10 shadow-2xl">
            {renderNavContent()}
          </div>
        </div>
      )}
    </>
  );
}
