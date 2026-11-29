import { Play, RotateCcw, ShieldCheck, Square } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ActivityModule, KeystrokeRecord, ToastNotification } from '../../types/security';

interface KeyboardTesterModuleProps {
  onNotify: (type: ToastNotification['type'], title: string, message: string) => void;
  onRecordActivity: (
    module: ActivityModule,
    action: string,
    detail: string,
    outcome?: 'success' | 'error'
  ) => void;
}

const PRACTICE_PASSAGES = [
  {
    id: 'aes',
    title: 'Authenticated Encryption',
    text: 'AES-256-GCM protects both confidentiality and integrity by producing an authentication tag alongside ciphertext.',
  },
  {
    id: 'kdf',
    title: 'Key Derivation & Salts',
    text: 'PBKDF2 stretches a user passphrase with a unique random salt across hundreds of thousands of SHA-256 rounds.',
  },
  {
    id: 'privacy',
    title: 'Keyboard Privacy',
    text: 'Consent-based input testing stays strictly inside its dedicated text box and never monitors other windows or passwords.',
  },
];

function formatKeyLabel(key: string): string {
  if (key === ' ') return 'Space';
  if (key.length === 1) return key;
  return key;
}

export function KeyboardTesterModule({
  onNotify,
  onRecordActivity,
}: KeyboardTesterModuleProps) {
  const [testMode, setTestMode] = useState<'accuracy' | 'free'>('accuracy');
  const [passageIdx, setPassageIdx] = useState(0);
  const [isTesting, setIsTesting] = useState(false);
  const [typedText, setTypedText] = useState('');
  const [keyEvents, setKeyEvents] = useState<KeystrokeRecord[]>([]);
  const [totalKeystrokes, setTotalKeystrokes] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);

  const startedAtRef = useRef<number | null>(null);
  const nextEventIdRef = useRef(1);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const activePassage = PRACTICE_PASSAGES[passageIdx];

  // Timer ticks only while user has actively started the test
  useEffect(() => {
    if (!isTesting) return;
    const interval = window.setInterval(() => {
      if (startedAtRef.current !== null) {
        setElapsedMs(Date.now() - startedAtRef.current);
      }
    }, 200);
    return () => window.clearInterval(interval);
  }, [isTesting]);

  const metrics = useMemo(() => {
    const charCount = typedText.length;
    const elapsedMinutes = elapsedMs > 0 ? elapsedMs / 60_000 : 0;
    const cpm = elapsedMinutes > 0 ? Math.round(charCount / elapsedMinutes) : 0;
    const wpm = elapsedMinutes > 0 ? Math.round(charCount / 5 / elapsedMinutes) : 0;

    if (testMode === 'free') {
      return {
        charCount,
        cpm,
        wpm,
        accuracy: null as number | null,
        completed: false,
      };
    }

    const target = activePassage.text;
    let correct = 0;
    for (let i = 0; i < typedText.length; i++) {
      if (i < target.length && typedText[i] === target[i]) {
        correct++;
      }
    }
    const accuracy = typedText.length > 0 ? Math.round((correct / typedText.length) * 100) : 100;
    const completed = typedText === target;

    return {
      charCount,
      cpm,
      wpm,
      accuracy,
      completed,
    };
  }, [typedText, elapsedMs, testMode, activePassage.text]);

  const handleStartTest = () => {
    setIsTesting(true);
    startedAtRef.current = Date.now() - elapsedMs;
    window.setTimeout(() => {
      textareaRef.current?.focus();
    }, 20);
    onNotify(
      'info',
      'Typing Test Active',
      'Keystroke telemetry is active strictly inside the dedicated typing box.'
    );
  };

  const handleStopTest = () => {
    if (!isTesting) return;
    setIsTesting(false);
    if (startedAtRef.current !== null) {
      setElapsedMs(Date.now() - startedAtRef.current);
    }
    onNotify(
      'success',
      'Typing Test Stopped',
      `Recorded ${typedText.length} characters at ${metrics.wpm} WPM.`
    );
    onRecordActivity(
      'Keyboard Tester',
      'Completed scoped typing session',
      `${typedText.length} chars · ${metrics.wpm} WPM${
        metrics.accuracy !== null ? ` · ${metrics.accuracy}% accuracy` : ''
      }`,
      'success'
    );
  };

  const handleClearTest = () => {
    setIsTesting(false);
    setTypedText('');
    setKeyEvents([]);
    setTotalKeystrokes(0);
    setElapsedMs(0);
    startedAtRef.current = null;
  };

  /**
   * Scoped exclusively to the dedicated <textarea> element.
   * Never attaches global window/document listeners and never transmits keystrokes.
   */
  const handleScopedKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!isTesting) return;

    if (startedAtRef.current === null) {
      startedAtRef.current = Date.now();
    }

    const modifiers: string[] = [];
    if (e.ctrlKey) modifiers.push('Ctrl');
    if (e.altKey) modifiers.push('Alt');
    if (e.shiftKey) modifiers.push('Shift');
    if (e.metaKey) modifiers.push('Meta');

    const record: KeystrokeRecord = {
      id: nextEventIdRef.current++,
      key: formatKeyLabel(e.key),
      code: e.code || 'Unknown',
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      modifiers,
    };

    setTotalKeystrokes((prev) => prev + 1);
    setKeyEvents((prev) => [record, ...prev].slice(0, 30));
  };

  const handleScopedChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (!isTesting) return;
    const nextValue = e.target.value;
    setTypedText(nextValue);

    if (testMode === 'accuracy' && nextValue === activePassage.text) {
      setIsTesting(false);
      const finalElapsed =
        startedAtRef.current !== null ? Date.now() - startedAtRef.current : elapsedMs;
      setElapsedMs(finalElapsed);
      const finalWpm =
        finalElapsed > 0 ? Math.round(nextValue.length / 5 / (finalElapsed / 60_000)) : 0;

      onNotify(
        'success',
        'Passage Completed',
        `100% match achieved at ${finalWpm} WPM.`
      );
      onRecordActivity(
        'Keyboard Tester',
        'Completed accuracy passage',
        `${nextValue.length} chars · ${finalWpm} WPM · 100% accuracy`,
        'success'
      );
    }
  };

  const formattedTime = `${(elapsedMs / 1000).toFixed(1)}s`;

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-50 [text-wrap:balance]">
            Keyboard Activity Tester
          </h1>
          <p className="mt-1.5 text-sm text-slate-400 max-w-2xl leading-relaxed">
            A safe, consent-based educational typing monitor demonstrating how keyboard events work
            exclusively inside an explicit web input field.
          </p>
        </div>

        {/* Mode Tabs */}
        <div
          className="inline-flex items-center rounded-lg border border-slate-800 bg-[#080E1B] p-1 self-start sm:self-auto"
          role="tablist"
          aria-label="Keyboard tester mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={testMode === 'accuracy'}
            onClick={() => {
              setTestMode('accuracy');
              handleClearTest();
            }}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              testMode === 'accuracy'
                ? 'bg-blue-600 text-white'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Accuracy Test
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={testMode === 'free'}
            onClick={() => {
              setTestMode('free');
              handleClearTest();
            }}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              testMode === 'free'
                ? 'bg-blue-600 text-white'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Free Typing
          </button>
        </div>
      </div>

      {/* Explicit Privacy & Scope Banner */}
      <div className="flex items-start gap-3 rounded-xl border border-cyan-500/30 bg-cyan-500/8 px-4 py-3.5 text-xs text-slate-200">
        <ShieldCheck className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          <span className="font-semibold text-cyan-200">Strictly scoped consent sandbox:</span>{' '}
          Keystroke inspection only operates when you press Start Test and type directly inside the
          input box below. No global keyboard hooks, no background monitoring, no password capture,
          and zero network transmission.
        </p>
      </div>

      {/* Live Numeric Metrics Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-5 gap-4" aria-label="Typing metrics">
        <div className="glass-surface rounded-xl border border-slate-800/90 p-4">
          <p className="text-xs text-slate-400">Characters Typed</p>
          <p className="mt-1.5 text-2xl font-semibold text-slate-50 font-mono tabular-nums">
            {metrics.charCount}
          </p>
        </div>
        <div className="glass-surface rounded-xl border border-slate-800/90 p-4">
          <p className="text-xs text-slate-400">Typing Speed</p>
          <p className="mt-1.5 text-2xl font-semibold text-cyan-300 font-mono tabular-nums">
            {metrics.wpm} <span className="text-xs font-normal text-slate-400">WPM</span>
          </p>
        </div>
        <div className="glass-surface rounded-xl border border-slate-800/90 p-4">
          <p className="text-xs text-slate-400">Characters / Min</p>
          <p className="mt-1.5 text-2xl font-semibold text-slate-100 font-mono tabular-nums">
            {metrics.cpm}
          </p>
        </div>
        <div className="glass-surface rounded-xl border border-slate-800/90 p-4">
          <p className="text-xs text-slate-400">Accuracy</p>
          <p className="mt-1.5 text-2xl font-semibold text-emerald-300 font-mono tabular-nums">
            {metrics.accuracy !== null ? `${metrics.accuracy}%` : 'N/A'}
          </p>
        </div>
        <div className="glass-surface rounded-xl border border-slate-800/90 p-4 col-span-2 sm:col-span-1">
          <p className="text-xs text-slate-400">Elapsed Time</p>
          <p className="mt-1.5 text-2xl font-semibold text-slate-100 font-mono tabular-nums">
            {formattedTime}
          </p>
        </div>
      </section>

      {/* Typing Sandbox & Scoped Key Inspector */}
      <section className="glass-surface rounded-2xl border border-slate-800/90 p-5 sm:p-7 space-y-6">
        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={isTesting}
              onClick={handleStartTest}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-45 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>Start Test</span>
            </button>

            <button
              type="button"
              disabled={!isTesting}
              onClick={handleStopTest}
              className="inline-flex items-center gap-2 rounded-lg border border-amber-500/45 bg-amber-500/12 px-4 py-2.5 text-sm font-medium text-amber-200 hover:bg-amber-500/20 disabled:opacity-40 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <Square className="h-4 w-4" aria-hidden="true" />
              <span>Stop Test</span>
            </button>

            <button
              type="button"
              onClick={handleClearTest}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/70 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Clear Test</span>
            </button>
          </div>

          <div className="text-xs text-slate-400 font-mono tabular-nums">
            Session state:{' '}
            <span className={isTesting ? 'text-cyan-300 font-medium' : 'text-slate-300'}>
              {isTesting ? 'Recording inside input box' : 'Stopped'}
            </span>{' '}
            · Keystrokes: {totalKeystrokes}
          </div>
        </div>

        {/* Accuracy Reference Passage */}
        {testMode === 'accuracy' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-300">
                Reference Passage — Type the sentence below to measure accuracy
              </p>
              <div className="flex items-center gap-1.5">
                {PRACTICE_PASSAGES.map((passage, idx) => (
                  <button
                    key={passage.id}
                    type="button"
                    onClick={() => {
                      setPassageIdx(idx);
                      handleClearTest();
                    }}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      passageIdx === idx
                        ? 'bg-slate-800 text-cyan-300 border border-slate-700'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {passage.title}
                  </button>
                ))}
              </div>
            </div>

            <div
              className="rounded-xl border border-slate-800 bg-[#050A12] p-4 font-mono text-sm leading-relaxed select-none"
              aria-label="Target typing passage"
            >
              {activePassage.text.split('').map((char, index) => {
                let tone = 'text-slate-400';
                if (index < typedText.length) {
                  tone =
                    typedText[index] === char
                      ? 'text-emerald-300 bg-emerald-500/10'
                      : 'text-rose-300 bg-rose-500/20 underline decoration-rose-400';
                } else if (index === typedText.length && isTesting) {
                  tone = 'text-slate-100 bg-cyan-500/25';
                }
                return (
                  <span key={index} className={tone}>
                    {char}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {/* Dedicated Scoped Typing Input */}
        <div className="space-y-2">
          <label htmlFor="scoped-keyboard-input" className="block text-sm font-medium text-slate-200">
            Dedicated Keyboard Testing Input Box
          </label>
          <textarea
            ref={textareaRef}
            id="scoped-keyboard-input"
            rows={4}
            value={typedText}
            onKeyDown={handleScopedKeyDown}
            onChange={handleScopedChange}
            readOnly={!isTesting}
            spellCheck={false}
            autoComplete="off"
            placeholder={
              isTesting
                ? 'Type here to inspect scoped keyboard events, speed, and accuracy...'
                : 'Click "Start Test" above to activate this input box.'
            }
            className={`w-full rounded-xl border p-4 text-sm font-mono leading-relaxed transition-colors focus:outline-none ${
              isTesting
                ? 'border-cyan-500/60 bg-[#070D19] text-slate-100 placeholder:text-slate-500 focus:ring-2 focus:ring-cyan-400/25'
                : 'border-slate-800 bg-[#050A12] text-slate-400 placeholder:text-slate-600 cursor-not-allowed'
            }`}
          />
        </div>

        {/* Scoped Key Event Table */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-200">
              Recent Keystrokes Inside Input Box
            </h2>
            <span className="text-xs text-slate-500">
              Showing latest {keyEvents.length} of {totalKeystrokes} events (memory only)
            </span>
          </div>

          {keyEvents.length === 0 ? (
            <div className="rounded-xl border border-slate-800/80 bg-[#050A12] px-4 py-8 text-center text-xs text-slate-500">
              No keystrokes recorded. Start the test and type in the dedicated box above to inspect
              local DOM keyboard events.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-800/90">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#080E1B] text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">#</th>
                    <th className="px-4 py-2.5 font-medium">Key Pressed</th>
                    <th className="px-4 py-2.5 font-medium">Physical Code</th>
                    <th className="px-4 py-2.5 font-medium">Modifiers</th>
                    <th className="px-4 py-2.5 font-medium text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 bg-[#060C17] font-mono tabular-nums">
                  {keyEvents.slice(0, 12).map((evt) => (
                    <tr key={evt.id} className="hover:bg-slate-800/35 transition-colors">
                      <td className="px-4 py-2.5 text-slate-500">{evt.id}</td>
                      <td className="px-4 py-2.5 text-cyan-300 font-medium">{evt.key}</td>
                      <td className="px-4 py-2.5 text-slate-300">{evt.code}</td>
                      <td className="px-4 py-2.5 text-slate-400">
                        {evt.modifiers.length > 0 ? evt.modifiers.join(' + ') : 'None'}
                      </td>
                      <td className="px-4 py-2.5 text-right text-slate-400">{evt.timestamp}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
