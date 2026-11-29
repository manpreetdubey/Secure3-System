import { AlertCircle, Loader2, Send, ShieldCheck, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { askSecurityAssistant, checkAssistantHealth } from '../services/assistantService';
import type { AssistantMessage } from '../types/security';

interface AssistantDrawerProps {
  open: boolean;
  onClose: () => void;
}

const STARTER_PROMPTS = [
  'How does AES-256-GCM protect against ciphertext tampering?',
  'Why does Secure3 use 600,000 PBKDF2 iterations?',
  'What is the difference between a salt and an initialization vector?',
  'How does the .sec3img binary image format work?',
];

export function AssistantDrawer({ open, onClose }: AssistantDrawerProps) {
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [serverReady, setServerReady] = useState<boolean | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    checkAssistantHealth().then((status) => {
      if (active) {
        setServerReady(status.reachable && status.assistantAvailable);
      }
    });
    return () => {
      active = false;
    };
  }, [open]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, error]);

  if (!open) return null;

  const submitQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    setError(null);
    const userMsg: AssistantMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const reply = await askSecurityAssistant(trimmed, messages);
      const modelMsg: AssistantMessage = {
        id: `m-${Date.now()}`,
        role: 'model',
        text: reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, modelMsg]);
      setServerReady(true);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Failed to connect to the Gemini security assistant.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitQuestion(input);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Cybersecurity Learning Assistant"
    >
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-slate-800 bg-[#080F1E] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-800 px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-50">
              Cybersecurity Learning Assistant
            </h2>
            <p className="text-xs text-slate-400">
              Optional educational guidance · Gemini server-side API
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setError(null);
                }}
                aria-label="Clear conversation"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition-colors"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close assistant panel"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition-colors"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Strict Privacy Notice */}
        <div className="flex items-start gap-2.5 border-b border-slate-800/80 bg-[#0B1426] px-5 py-3 text-xs text-slate-300">
          <ShieldCheck className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed">
            Privacy boundary: This assistant only sees questions you type here. Never paste
            passwords, encryption keys, private messages, or personal files.
          </p>
        </div>

        {serverReady === false && (
          <div className="mx-5 mt-4 flex items-start gap-2.5 rounded-lg border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200">
            <AlertCircle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed">
              The Gemini API key is not currently active on the server. All local encryption,
              decryption, and keyboard testing modules work fully offline without it.
            </p>
          </div>
        )}

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
          {messages.length === 0 ? (
            <div className="space-y-5">
              <div className="space-y-1.5">
                <p className="text-sm font-medium text-slate-200">
                  Ask about cryptography or Secure3 modules
                </p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Explore how AES-256-GCM, PBKDF2, salts, initialization vectors, and safe
                  browser cryptography work.
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-500">Suggested questions</p>
                <div className="grid gap-2">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={loading}
                      onClick={() => void submitQuestion(prompt)}
                      className="text-left rounded-lg border border-slate-800 bg-[#0D1628] px-3.5 py-2.5 text-xs text-slate-200 hover:border-blue-500/50 hover:bg-slate-800/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap break-words ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-800 bg-[#0E182B] text-slate-200'
                  }`}
                >
                  {msg.text}
                </div>
                <span className="mt-1 text-[11px] text-slate-500 tabular-nums">
                  {msg.role === 'user' ? 'You' : 'Security Assistant'} · {msg.timestamp}
                </span>
              </div>
            ))
          )}

          {loading && (
            <div className="flex items-center gap-2.5 text-xs text-slate-400 py-1">
              <Loader2 className="h-4 w-4 animate-spin text-cyan-400" aria-hidden="true" />
              <span>Generating educational explanation...</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-200"
            >
              <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="leading-relaxed">{error}</p>
            </div>
          )}
        </div>

        {/* Input Form */}
        <form
          onSubmit={handleSubmit}
          className="border-t border-slate-800 bg-[#060B14] p-4"
        >
          <div className="flex items-end gap-2">
            <label htmlFor="assistant-question-input" className="sr-only">
              Ask a cybersecurity question
            </label>
            <textarea
              id="assistant-question-input"
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void submitQuestion(input);
                }
              }}
              placeholder="Ask about AES-256-GCM, PBKDF2, salts, or keyboard privacy..."
              maxLength={2000}
              disabled={loading}
              className="flex-1 resize-none rounded-lg border border-slate-700/90 bg-[#0B1221] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/25 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send question"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-45 disabled:hover:bg-blue-600 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
