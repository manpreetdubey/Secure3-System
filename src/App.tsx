import { useEffect, useState } from 'react';
import { AssistantDrawer } from './components/AssistantDrawer';
import { Sidebar } from './components/Sidebar';
import { ToastContainer } from './components/ToastContainer';
import { TopBar } from './components/TopBar';
import { useNotifications } from './hooks/useNotifications';
import { useSecurityState } from './hooks/useSecurityState';
import { ImageEncryptionModule } from './modules/ImageEncryption/ImageEncryptionModule';
import { KeyboardTesterModule } from './modules/KeyboardTester/KeyboardTesterModule';
import { TextEncryptionModule } from './modules/TextEncryption/TextEncryptionModule';
import { AboutPage } from './pages/AboutPage';
import { DashboardPage } from './pages/DashboardPage';
import { SecurityInfoPage } from './pages/SecurityInfoPage';
import { SettingsPage } from './pages/SettingsPage';
import type { PageId } from './types/security';

const VALID_PAGES: readonly PageId[] = [
  'dashboard',
  'text-encryption',
  'image-encryption',
  'keyboard-tester',
  'security-info',
  'about',
  'settings',
];

function getInitialPageFromHash(): PageId {
  const hash = window.location.hash.replace(/^#\/?/, '') as PageId;
  return VALID_PAGES.includes(hash) ? hash : 'dashboard';
}

export default function App() {
  const [activePage, setActivePage] = useState<PageId>(() => getInitialPageFromHash());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);

  const { notifications, notify, dismiss } = useNotifications();
  const {
    settings,
    activities,
    recordActivity,
    updateSettings,
    clearActivityLog,
    clearAllLocalData,
  } = useSecurityState();

  useEffect(() => {
    const onHashChange = () => {
      setActivePage(getInitialPageFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleNavigate = (page: PageId) => {
    setActivePage(page);
    if (window.location.hash !== `#${page}`) {
      window.history.replaceState(null, '', `#${page}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderActivePage = () => {
    switch (activePage) {
      case 'dashboard':
        return (
          <DashboardPage
            settings={settings}
            activities={activities}
            onNavigate={handleNavigate}
            onOpenAssistant={() => setAssistantOpen(true)}
            onClearActivities={() => {
              clearActivityLog();
              notify('success', 'Activity Log Cleared', 'Local operational history was cleared.');
            }}
          />
        );
      case 'text-encryption':
        return (
          <TextEncryptionModule
            pbkdf2Iterations={settings.pbkdf2Iterations}
            onNotify={notify}
            onRecordActivity={recordActivity}
          />
        );
      case 'image-encryption':
        return (
          <ImageEncryptionModule
            pbkdf2Iterations={settings.pbkdf2Iterations}
            onNotify={notify}
            onRecordActivity={recordActivity}
          />
        );
      case 'keyboard-tester':
        return (
          <KeyboardTesterModule onNotify={notify} onRecordActivity={recordActivity} />
        );
      case 'security-info':
        return <SecurityInfoPage onOpenAssistant={() => setAssistantOpen(true)} />;
      case 'about':
        return <AboutPage onNavigate={handleNavigate} />;
      case 'settings':
        return (
          <SettingsPage
            settings={settings}
            activityCount={activities.length}
            onUpdateSettings={updateSettings}
            onClearActivityLog={clearActivityLog}
            onClearAllLocalData={clearAllLocalData}
            onNotify={notify}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#060B14] text-slate-100 flex">
      <Sidebar
        activePage={activePage}
        onSelectPage={handleNavigate}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        <TopBar
          activePage={activePage}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenAssistant={() => setAssistantOpen(true)}
        />

        <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9">
          {renderActivePage()}
        </main>

        <footer className="border-t border-slate-800/70 px-4 sm:px-6 lg:px-8 py-5 text-xs text-slate-500">
          <div className="max-w-[1200px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <p>Secure3 System · Local Web Crypto AES-256-GCM Cybersecurity Suite</p>
            <p>Zero password storage · Zero private file uploads</p>
          </div>
        </footer>
      </div>

      <AssistantDrawer open={assistantOpen} onClose={() => setAssistantOpen(false)} />
      <ToastContainer notifications={notifications} onDismiss={dismiss} />
    </div>
  );
}
