import { AlertTriangle, CheckCircle2, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { checkAssistantHealth, type AssistantHealthStatus } from '../services/assistantService';
import type { SecuritySettings, ToastNotification } from '../types/security';

interface SettingsPageProps {
  settings: SecuritySettings;
  activityCount: number;
  onUpdateSettings: (patch: Partial<SecuritySettings>) => void;
  onClearActivityLog: () => void;
  onClearAllLocalData: () => void;
  onNotify: (type: ToastNotification['type'], title: string, message: string) => void;
}

const ITERATION_OPTIONS = [
  {
    value: 600_000,
    label: '600,000 iterations',
    note: 'OWASP recommended baseline for PBKDF2-HMAC-SHA256',
  },
  {
    value: 800_000,
    label: '800,000 iterations',
    note: 'Higher key-stretching work factor (~30% slower derivation)',
  },
  {
    value: 1_000_000,
    label: '1,000,000 iterations',
    note: 'Archival strength for high-value encrypted payloads',
  },
];

export function SettingsPage({
  settings,
  activityCount,
  onUpdateSettings,
  onClearActivityLog,
  onClearAllLocalData,
  onNotify,
}: SettingsPageProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [assistantHealth, setAssistantHealth] = useState<AssistantHealthStatus | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);

  const runHealthCheck = async () => {
    setCheckingHealth(true);
    const status = await checkAssistantHealth();
    setAssistantHealth(status);
    setCheckingHealth(false);
  };

  useEffect(() => {
    void runHealthCheck();
  }, []);

  return (
    <div className="space-y-8 max-w-3xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-50 [text-wrap:balance]">
          Settings &amp; Privacy Controls
        </h1>
        <p className="mt-1.5 text-sm text-slate-400 leading-relaxed">
          Configure local cryptographic work factors, manage consent for non-sensitive activity
          logging, and wipe stored browser preferences.
        </p>
      </div>

      {/* Cryptographic Parameters */}
      <section className="glass-surface rounded-2xl border border-slate-800/90 p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            PBKDF2 Key Derivation Work Factor
          </h2>
          <p className="mt-1 text-xs text-slate-400 leading-relaxed">
            Applies to new Text and Image encryptions. Decryption always reads the exact iteration
            count stored in each encrypted container automatically.
          </p>
        </div>

        <div className="space-y-2.5" role="radiogroup" aria-label="PBKDF2 iteration count">
          {ITERATION_OPTIONS.map((option) => {
            const selected = settings.pbkdf2Iterations === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => {
                  onUpdateSettings({ pbkdf2Iterations: option.value });
                  onNotify(
                    'success',
                    'Work Factor Updated',
                    `New encryptions will use ${option.value.toLocaleString()} PBKDF2-SHA256 iterations.`
                  );
                }}
                className={`w-full flex items-start justify-between gap-4 rounded-xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                  selected
                    ? 'border-blue-500/60 bg-blue-600/12'
                    : 'border-slate-800 bg-[#070D19] hover:border-slate-700'
                }`}
              >
                <div>
                  <p className="text-sm font-medium text-slate-100 font-mono tabular-nums">
                    {option.label}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">{option.note}</p>
                </div>
                {selected && (
                  <CheckCircle2
                    className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Local Activity Consent */}
      <section className="glass-surface rounded-2xl border border-slate-800/90 p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-100">Local Activity Logging</h2>
            <p className="text-xs text-slate-400 leading-relaxed max-w-xl">
              When enabled, records non-sensitive operational events (such as action name, module,
              and byte size) in your browser&apos;s localStorage. Passwords, keys, plaintexts,
              filenames, and keystrokes are never logged.
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.enableActivityLog}
            aria-label="Toggle local activity logging"
            onClick={() => {
              const next = !settings.enableActivityLog;
              onUpdateSettings({ enableActivityLog: next });
              onNotify(
                'info',
                next ? 'Activity Logging Enabled' : 'Activity Logging Disabled',
                next
                  ? 'Non-sensitive operational events will appear on your Dashboard.'
                  : 'Local activity history has been cleared and logging is paused.'
              );
            }}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              settings.enableActivityLog
                ? 'bg-blue-600 border-blue-500'
                : 'bg-slate-800 border-slate-700'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                settings.enableActivityLog ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-800/80">
          <span className="text-xs text-slate-400 font-mono tabular-nums">
            Stored local entries: {activityCount}
          </span>
          <button
            type="button"
            disabled={activityCount === 0}
            onClick={() => {
              onClearActivityLog();
              onNotify('success', 'Activity Log Cleared', 'All local activity entries were removed.');
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear Activity History</span>
          </button>
        </div>
      </section>

      {/* Optional Gemini Assistant Status */}
      <section className="glass-surface rounded-2xl border border-slate-800/90 p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-100">
              Optional Gemini Learning Assistant
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Managed via server-side environment configuration. All encryption, decryption, and
              keyboard tools remain 100% functional locally even when the assistant is offline.
            </p>
          </div>

          <button
            type="button"
            disabled={checkingHealth}
            onClick={() => void runHealthCheck()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${checkingHealth ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Recheck</span>
          </button>
        </div>

        <div className="flex items-center gap-2.5 rounded-xl border border-slate-800 bg-[#070D19] px-4 py-3 text-xs">
          <ShieldCheck
            className={`h-4 w-4 shrink-0 ${
              assistantHealth?.assistantAvailable ? 'text-emerald-400' : 'text-amber-400'
            }`}
            aria-hidden="true"
          />
          <span className="text-slate-300">
            {assistantHealth === null
              ? 'Checking server assistant availability...'
              : assistantHealth.assistantAvailable
                ? 'Server-side Gemini educational endpoint is ready.'
                : assistantHealth.reachable
                  ? 'Server is running, but no GEMINI_API_KEY is configured. Local security tools operate normally.'
                  : 'Unable to reach backend server. Local browser security tools remain operational.'}
          </span>
        </div>
      </section>

      {/* Clear All Local Data */}
      <section className="glass-surface rounded-2xl border border-rose-500/30 p-6 space-y-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-100">Clear All Local Data</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Removes all locally stored activity logs and resets Secure3 System preferences back to
              factory defaults.
            </p>
          </div>
        </div>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-rose-500/45 bg-rose-500/12 px-4 py-2 text-xs font-medium text-rose-200 hover:bg-rose-500/20 transition-colors whitespace-nowrap"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Clear Local Data</span>
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                onClearAllLocalData();
                setConfirmReset(false);
                onNotify(
                  'success',
                  'Local Data Cleared',
                  'All local activity records and saved preferences have been reset.'
                );
              }}
              className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-medium text-white hover:bg-rose-500 transition-colors whitespace-nowrap"
            >
              Confirm Reset
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
