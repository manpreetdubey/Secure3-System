import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileLock2,
  Image as ImageIcon,
  Keyboard,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import type { ActivityEntry, PageId, SecuritySettings } from '../types/security';

const HERO_IMAGE_PATH = '/src/assets/images/cyber_vault_abstract_1795948230668.jpg';

interface DashboardPageProps {
  settings: SecuritySettings;
  activities: ActivityEntry[];
  onNavigate: (page: PageId) => void;
  onOpenAssistant: () => void;
  onClearActivities: () => void;
}

export function DashboardPage({
  settings,
  activities,
  onNavigate,
  onOpenAssistant,
  onClearActivities,
}: DashboardPageProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const modules = [
    {
      id: 'text-encryption' as PageId,
      title: 'Text Encryption',
      summary:
        'Encrypt and decrypt UTF-8 text into versioned Secure3 v1 armored blocks with authenticated AES-256-GCM.',
      meta: 'AES-256-GCM · 16B Salt · 12B IV',
      actionLabel: 'Open Text Tool',
      icon: FileLock2,
    },
    {
      id: 'image-encryption' as PageId,
      title: 'Image Encryption',
      summary:
        'Protect PNG, JPG, JPEG, and WEBP files in lossless .sec3img binary containers with SHA-256 verification.',
      meta: 'Binary File API · Lossless · AAD Bound',
      actionLabel: 'Open Image Tool',
      icon: ImageIcon,
    },
    {
      id: 'keyboard-tester' as PageId,
      title: 'Keyboard Tester',
      summary:
        'Consent-based typing speed, accuracy, and event inspector strictly confined to a single webpage input box.',
      meta: 'Scoped Sandbox · Zero Global Hooks',
      actionLabel: 'Open Keyboard Tester',
      icon: Keyboard,
    },
  ];

  const formatTimestamp = (iso: string) => {
    try {
      return new Date(iso).toLocaleString([], {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  return (
    <div className="space-y-8">
      {/* Welcome Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-800/90 bg-[#0A1324]">
        {!heroImgFailed && (
          <img
            src={HERO_IMAGE_PATH}
            alt="Layered dark anodized aluminum security vault plates"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 h-full w-full object-cover opacity-55"
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#060B14]/95 via-[#060B14]/82 to-[#060B14]/55"
          aria-hidden="true"
        />

        <div className="relative z-10 p-6 sm:p-9 lg:p-10 max-w-3xl space-y-5">
          <p className="text-xs font-medium text-cyan-300">
            Local-First Browser Cryptography Suite · 3 Active Security Tools
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-50 [text-wrap:balance]">
            Welcome to Secure3 System
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
            Perform authenticated AES-256-GCM text encryption, lossless binary image encryption, and
            safe consent-based keyboard activity testing directly inside your browser—without
            uploading passwords or private files.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('text-encryption')}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-500 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <span>Start Encrypting Text</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('security-info')}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#0B1426]/90 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <BookOpen className="h-4 w-4 text-cyan-400" aria-hidden="true" />
              <span>Security Architecture</span>
            </button>
          </div>
        </div>
      </section>

      {/* Core Security Specifications Strip (Real Parameters Only) */}
      <section
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        aria-label="Security specifications"
      >
        <div className="glass-surface rounded-xl border border-slate-800/90 p-5">
          <p className="text-xs text-slate-400">Security Modules</p>
          <p className="mt-1.5 text-2xl font-semibold text-slate-50 font-mono tabular-nums">3</p>
          <p className="mt-1 text-xs text-slate-400">Text · Image · Scoped Keyboard</p>
        </div>

        <div className="glass-surface rounded-xl border border-slate-800/90 p-5">
          <p className="text-xs text-slate-400">Cipher Standard</p>
          <p className="mt-1.5 text-2xl font-semibold text-cyan-300 font-mono">AES-256-GCM</p>
          <p className="mt-1 text-xs text-slate-400">Authenticated Web Crypto API</p>
        </div>

        <div className="glass-surface rounded-xl border border-slate-800/90 p-5">
          <p className="text-xs text-slate-400">Key Derivation</p>
          <p className="mt-1.5 text-2xl font-semibold text-slate-50 font-mono tabular-nums">
            {settings.pbkdf2Iterations.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-400">PBKDF2-SHA256 iterations</p>
        </div>

        <div className="glass-surface rounded-xl border border-slate-800/90 p-5">
          <p className="text-xs text-slate-400">Recorded Local Events</p>
          <p className="mt-1.5 text-2xl font-semibold text-slate-50 font-mono tabular-nums">
            {settings.enableActivityLog ? activities.length : 'Off'}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {settings.enableActivityLog ? 'Non-sensitive metadata only' : 'Logging paused by user'}
          </p>
        </div>
      </section>

      {/* Three Module Shortcuts */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-slate-100">Core Security Modules</h2>
          <span className="text-xs text-slate-400">All cryptography runs locally in your browser</span>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {modules.map((mod) => {
            const Icon = mod.icon;
            return (
              <div
                key={mod.id}
                className="glass-surface flex flex-col justify-between rounded-2xl border border-slate-800/90 p-6 hover:border-blue-500/45 transition-colors"
              >
                <div className="space-y-3.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600/15 border border-blue-500/30 text-cyan-300">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-slate-50">{mod.title}</h3>
                    <p className="mt-1 text-xs text-slate-500 font-mono">{mod.meta}</p>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">{mod.summary}</p>
                </div>

                <div className="pt-5 mt-5 border-t border-slate-800/70">
                  <button
                    type="button"
                    onClick={() => onNavigate(mod.id)}
                    className="inline-flex items-center gap-2 text-sm font-medium text-cyan-300 hover:text-cyan-200 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-md"
                  >
                    <span>{mod.actionLabel}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Security Overview + Recent Local Activities */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Security Overview */}
        <section className="lg:col-span-5 glass-surface rounded-2xl border border-slate-800/90 p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-cyan-400 shrink-0" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-100">Security Overview</h2>
          </div>

          <dl className="divide-y divide-slate-800/70 text-sm">
            <div className="py-3 first:pt-0">
              <dt className="font-medium text-slate-200">Zero Server Transmission for Secrets</dt>
              <dd className="mt-1 text-xs text-slate-400 leading-relaxed">
                Plaintext, passwords, derived keys, and uploaded images stay inside browser memory
                using the native Web Crypto API.
              </dd>
            </div>
            <div className="py-3">
              <dt className="font-medium text-slate-200">Unique Entropy Per Operation</dt>
              <dd className="mt-1 text-xs text-slate-400 leading-relaxed">
                Every encryption generates a fresh 16-byte cryptographic salt and 12-byte IV via{' '}
                <code className="text-slate-300">crypto.getRandomValues</code>.
              </dd>
            </div>
            <div className="py-3">
              <dt className="font-medium text-slate-200">Optional Gemini Learning Assistant</dt>
              <dd className="mt-1 text-xs text-slate-400 leading-relaxed">
                Provides educational explanations only. Encryption and decryption modules operate
                independently even if the AI API is offline.
              </dd>
            </div>
          </dl>

          <button
            type="button"
            onClick={onOpenAssistant}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <span>Ask the Cybersecurity Assistant</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </section>

        {/* Recent Activities */}
        <section className="lg:col-span-7 glass-surface rounded-2xl border border-slate-800/90 p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-100">Recent Local Activity</h2>
                <p className="text-xs text-slate-400">
                  Non-sensitive operational events stored locally with your consent
                </p>
              </div>

              <div className="flex items-center gap-3">
                {activities.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearActivities}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-rose-300 transition-colors whitespace-nowrap"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Clear Log</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('settings')}
                  className="text-xs font-medium text-cyan-300 hover:text-cyan-200 transition-colors whitespace-nowrap"
                >
                  Privacy Settings
                </button>
              </div>
            </div>

            {!settings.enableActivityLog ? (
              <div className="rounded-xl border border-slate-800 bg-[#050A12] p-6 text-center space-y-2">
                <p className="text-sm font-medium text-slate-200">Local activity logging is off</p>
                <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                  You have disabled local activity tracking. No operational history is saved to
                  localStorage.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('settings')}
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300 hover:text-cyan-200"
                >
                  <span>Enable in Settings</span>
                </button>
              </div>
            ) : activities.length === 0 ? (
              <div className="rounded-xl border border-slate-800 bg-[#050A12] p-6 text-center space-y-2">
                <p className="text-sm font-medium text-slate-200">No recorded operations yet</p>
                <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                  Encrypt a message, protect an image, or complete a typing session to see real
                  non-sensitive local activity logged here.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-800/80">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#070D19] text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Action</th>
                      <th className="px-4 py-2.5 font-medium">Module</th>
                      <th className="px-4 py-2.5 font-medium">Details</th>
                      <th className="px-4 py-2.5 font-medium text-right">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 bg-[#060C17]">
                    {activities.slice(0, 7).map((entry) => (
                      <tr key={entry.id} className="hover:bg-slate-800/30 transition-colors">
                        <td className="px-4 py-2.5 text-slate-200 font-medium">
                          <span className="inline-flex items-center gap-1.5">
                            {entry.outcome === 'success' ? (
                              <CheckCircle2
                                className="h-3.5 w-3.5 text-emerald-400 shrink-0"
                                aria-hidden="true"
                              />
                            ) : (
                              <XCircle
                                className="h-3.5 w-3.5 text-rose-400 shrink-0"
                                aria-hidden="true"
                              />
                            )}
                            <span>{entry.action}</span>
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-slate-400 whitespace-nowrap">
                          {entry.module}
                        </td>
                        <td className="px-4 py-2.5 text-slate-400 font-mono truncate max-w-[200px]">
                          {entry.detail}
                        </td>
                        <td className="px-4 py-2.5 text-right text-slate-500 font-mono tabular-nums whitespace-nowrap">
                          {formatTimestamp(entry.timestamp)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
