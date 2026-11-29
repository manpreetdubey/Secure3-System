import {
  AlertCircle,
  ArrowDownUp,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileUp,
  Loader2,
  Lock,
  Trash2,
  Unlock,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { PasswordField } from '../../components/PasswordField';
import type { ActivityModule, ToastNotification } from '../../types/security';
import { formatBytes } from '../../utils/cryptoCommon';
import { decryptText, encryptText } from '../../utils/cryptoText';

interface TextEncryptionModuleProps {
  pbkdf2Iterations: number;
  onNotify: (type: ToastNotification['type'], title: string, message: string) => void;
  onRecordActivity: (
    module: ActivityModule,
    action: string,
    detail: string,
    outcome?: 'success' | 'error'
  ) => void;
}

interface OperationSummary {
  mode: 'encrypt' | 'decrypt';
  iterations: number;
  bytes: number;
  durationMs: number;
}

export function TextEncryptionModule({
  pbkdf2Iterations,
  onNotify,
  onRecordActivity,
}: TextEncryptionModuleProps) {
  const [inputText, setInputText] = useState('');
  const [password, setPassword] = useState('');
  const [outputText, setOutputText] = useState('');
  const [outputKind, setOutputKind] = useState<'encrypted' | 'decrypted' | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingLabel, setProcessingLabel] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [summary, setSummary] = useState<OperationSummary | null>(null);
  const [copied, setCopied] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleEncrypt = async () => {
    setErrorMessage(null);
    setSummary(null);

    if (!inputText.trim()) {
      const msg = 'Enter plaintext in the input area before encrypting.';
      setErrorMessage(msg);
      onNotify('error', 'Missing Text Input', msg);
      return;
    }
    if (!password) {
      const msg = 'Enter a password to derive the AES-256 encryption key.';
      setErrorMessage(msg);
      onNotify('error', 'Missing Password', msg);
      return;
    }

    setIsProcessing(true);
    setProcessingLabel(
      `Deriving 256-bit key (${pbkdf2Iterations.toLocaleString()} PBKDF2 rounds) & encrypting...`
    );

    try {
      const result = await encryptText(inputText, password, pbkdf2Iterations);
      setOutputText(result.armored);
      setOutputKind('encrypted');
      setSummary({
        mode: 'encrypt',
        iterations: result.metadata.iterations,
        bytes: result.metadata.plaintextBytes,
        durationMs: result.metadata.durationMs,
      });
      onNotify(
        'success',
        'Text Encrypted',
        `Authenticated AES-256-GCM payload generated in ${result.metadata.durationMs} ms.`
      );
      onRecordActivity(
        'Text Encryption',
        'Encrypted text message',
        `${formatBytes(result.metadata.plaintextBytes)} · ${result.metadata.iterations.toLocaleString()} iterations`,
        'success'
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unexpected encryption error.';
      setErrorMessage(msg);
      setOutputText('');
      setOutputKind(null);
      onNotify('error', 'Encryption Failed', msg);
      onRecordActivity('Text Encryption', 'Text encryption failed', msg, 'error');
    } finally {
      setIsProcessing(false);
      setProcessingLabel('');
    }
  };

  const handleDecrypt = async () => {
    setErrorMessage(null);
    setSummary(null);

    if (!inputText.trim()) {
      const msg = 'Paste or load a Secure3 encrypted text block in the input area.';
      setErrorMessage(msg);
      onNotify('error', 'Missing Ciphertext', msg);
      return;
    }
    if (!password) {
      const msg = 'Enter the password that was used to encrypt this text.';
      setErrorMessage(msg);
      onNotify('error', 'Missing Password', msg);
      return;
    }

    setIsProcessing(true);
    setProcessingLabel('Validating metadata, deriving key, and verifying GCM authentication tag...');

    try {
      const result = await decryptText(inputText, password);
      setOutputText(result.plaintext);
      setOutputKind('decrypted');
      setSummary({
        mode: 'decrypt',
        iterations: result.metadata.iterations,
        bytes: result.metadata.plaintextBytes,
        durationMs: result.metadata.durationMs,
      });
      onNotify(
        'success',
        'Text Decrypted',
        `Verified authenticity and recovered ${formatBytes(result.metadata.plaintextBytes)}.`
      );
      onRecordActivity(
        'Text Encryption',
        'Decrypted text message',
        `${formatBytes(result.metadata.plaintextBytes)} · verified GCM tag`,
        'success'
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to decrypt the provided text.';
      setErrorMessage(msg);
      setOutputText('');
      setOutputKind(null);
      onNotify('error', 'Decryption Failed', msg);
      onRecordActivity('Text Encryption', 'Text decryption failed', 'Invalid key or corrupted data', 'error');
    } finally {
      setIsProcessing(false);
      setProcessingLabel('');
    }
  };

  const handleCopyOutput = async () => {
    if (!outputText) return;
    try {
      await navigator.clipboard.writeText(outputText);
      setCopied(true);
      onNotify('success', 'Copied to Clipboard', 'Output content copied to your clipboard.');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify(
        'error',
        'Clipboard Unavailable',
        'Browser clipboard access was blocked. Select the output text and copy manually.'
      );
    }
  };

  const handleDownloadOutput = () => {
    if (!outputText) return;
    const isEncrypted = outputKind === 'encrypted';
    const blob = new Blob([outputText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = isEncrypted
      ? `secure3-encrypted-${Date.now()}.sec3.txt`
      : `secure3-decrypted-${Date.now()}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    onNotify(
      'success',
      'File Downloaded',
      isEncrypted
        ? 'Encrypted Secure3 text file saved to your device.'
        : 'Decrypted text file saved to your device.'
    );
  };

  const handleLoadTextFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      const msg = 'Text file exceeds the 5 MB limit for text encryption.';
      setErrorMessage(msg);
      onNotify('error', 'File Too Large', msg);
      return;
    }

    try {
      const content = await file.text();
      setInputText(content);
      setErrorMessage(null);
      onNotify('info', 'File Loaded', `Loaded "${file.name}" into the input box.`);
    } catch {
      const msg = 'Unable to read the selected text file.';
      setErrorMessage(msg);
      onNotify('error', 'Read Error', msg);
    }
  };

  const handleSwapOutputToInput = () => {
    if (!outputText) return;
    setInputText(outputText);
    setOutputText('');
    setOutputKind(null);
    setSummary(null);
    setErrorMessage(null);
  };

  const handleClear = () => {
    setInputText('');
    setPassword('');
    setOutputText('');
    setOutputKind(null);
    setSummary(null);
    setErrorMessage(null);
    setCopied(false);
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-50 [text-wrap:balance]">
            Text Encryption &amp; Decryption
          </h1>
          <p className="mt-1.5 text-sm text-slate-400 max-w-2xl leading-relaxed">
            Encrypt sensitive notes or decrypt versioned Secure3 armored blocks directly in your
            browser using AES-256-GCM and PBKDF2-SHA256.
          </p>
        </div>
        <div className="text-xs text-slate-400 font-mono tabular-nums whitespace-nowrap">
          AES-256-GCM · {pbkdf2Iterations.toLocaleString()} rounds · 16B Salt · 12B IV
        </div>
      </div>

      {/* Main Workspace Surface */}
      <section className="glass-surface rounded-2xl border border-slate-800/90 p-5 sm:p-7 space-y-6">
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Input Column */}
          <div className="space-y-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="text-crypto-input" className="text-sm font-medium text-slate-200">
                  Input Text or Encrypted Block
                </label>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-400 font-mono tabular-nums">
                    {inputText.length.toLocaleString()} chars
                  </span>
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300 hover:text-cyan-200 transition-colors disabled:opacity-50 whitespace-nowrap"
                  >
                    <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Load File</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".txt,.sec3,.json,text/plain"
                    onChange={(e) => void handleLoadTextFile(e)}
                    className="hidden"
                  />
                </div>
              </div>

              <textarea
                id="text-crypto-input"
                rows={10}
                value={inputText}
                onChange={(e) => {
                  setInputText(e.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                disabled={isProcessing}
                placeholder="Enter plain text (supports Unicode, emojis, multiline notes) to encrypt, or paste a -----BEGIN SECURE3 ENCRYPTED TEXT----- block to decrypt..."
                className="w-full rounded-xl border border-slate-700/90 bg-[#070D19] p-4 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/25 disabled:opacity-60 font-mono leading-relaxed"
              />
            </div>

            <PasswordField
              id="text-crypto-password"
              label="Encryption / Decryption Password"
              value={password}
              onChange={(val) => {
                setPassword(val);
                if (errorMessage) setErrorMessage(null);
              }}
              disabled={isProcessing}
              showStrength={true}
              helperText="Passwords are never stored or transmitted. Keep a secure copy to decrypt later."
            />

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => void handleEncrypt()}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                {isProcessing ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Lock className="h-4 w-4" aria-hidden="true" />
                )}
                <span>Encrypt Text</span>
              </button>

              <button
                type="button"
                disabled={isProcessing}
                onClick={() => void handleDecrypt()}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-cyan-500/45 bg-cyan-500/12 px-5 py-2.5 text-sm font-medium text-cyan-200 hover:bg-cyan-500/20 disabled:opacity-50 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                {isProcessing ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Unlock className="h-4 w-4" aria-hidden="true" />
                )}
                <span>Decrypt Text</span>
              </button>

              <button
                type="button"
                disabled={isProcessing}
                onClick={handleClear}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-900/70 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-50 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Clear</span>
              </button>
            </div>
          </div>

          {/* Output Column */}
          <div className="flex flex-col space-y-4">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="text-crypto-output" className="text-sm font-medium text-slate-200">
                {outputKind === 'encrypted'
                  ? 'Encrypted Output (Secure3 v1 Format)'
                  : outputKind === 'decrypted'
                    ? 'Decrypted Plaintext Output'
                    : 'Output'}
              </label>

              {outputText && (
                <button
                  type="button"
                  onClick={handleSwapOutputToInput}
                  disabled={isProcessing}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300 hover:text-cyan-200 transition-colors whitespace-nowrap"
                >
                  <ArrowDownUp className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Move to Input</span>
                </button>
              )}
            </div>

            <textarea
              id="text-crypto-output"
              rows={10}
              readOnly
              value={outputText}
              placeholder="Encrypted armored output or recovered plaintext will appear here..."
              className="w-full flex-1 min-h-[250px] rounded-xl border border-slate-800 bg-[#050A12] p-4 text-sm text-slate-100 placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none font-mono leading-relaxed"
            />

            {/* Output Utility Buttons */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={!outputText || isProcessing}
                onClick={() => void handleCopyOutput()}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-40 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{copied ? 'Copied' : 'Copy Output'}</span>
              </button>

              <button
                type="button"
                disabled={!outputText || isProcessing}
                onClick={handleDownloadOutput}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-40 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>
                  {outputKind === 'decrypted' ? 'Download Decrypted Text' : 'Download Encrypted Text'}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Live Status / Error / Result Banner */}
        {isProcessing && (
          <div className="flex items-center gap-3 rounded-xl border border-blue-500/35 bg-blue-500/10 px-4 py-3 text-sm text-blue-100">
            <Loader2 className="h-4 w-4 animate-spin text-cyan-400 shrink-0" aria-hidden="true" />
            <span>{processingLabel}</span>
          </div>
        )}

        {errorMessage && !isProcessing && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3.5 text-sm text-rose-100"
          >
            <AlertCircle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-medium text-rose-200">Operation could not be completed</p>
              <p className="mt-0.5 text-xs text-rose-200/90 leading-relaxed">{errorMessage}</p>
            </div>
          </div>
        )}

        {summary && !isProcessing && !errorMessage && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-100">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <span className="font-medium">
                {summary.mode === 'encrypt'
                  ? 'Encryption verified and authenticated with AES-256-GCM.'
                  : 'Decryption succeeded and GCM authentication tag verified.'}
              </span>
            </div>
            <div className="font-mono tabular-nums text-emerald-200/90">
              {formatBytes(summary.bytes)} · {summary.iterations.toLocaleString()} PBKDF2 rounds ·{' '}
              {summary.durationMs} ms
            </div>
          </div>
        )}
      </section>

      {/* Format Specification Footer */}
      <section className="border-t border-slate-800/80 pt-6 grid gap-6 md:grid-cols-3 text-sm">
        <div>
          <h2 className="font-semibold text-slate-200">Versioned Armored Format</h2>
          <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
            Every encrypted block includes format version, algorithm, PBKDF2 iteration count,
            16-byte random salt, and 12-byte random IV—portable across browser refreshes and devices.
          </p>
        </div>
        <div>
          <h2 className="font-semibold text-slate-200">Tamper-Evident Authentication</h2>
          <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
            Header parameters are cryptographically bound via AES-GCM Additional Authenticated Data
            (AAD). Modifying a single bit of metadata or ciphertext fails decryption immediately.
          </p>
        </div>
        <div>
          <h2 className="font-semibold text-slate-200">Zero Password Persistence</h2>
          <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
            Derived keys exist strictly as non-extractable Web Crypto objects in memory and are
            discarded once the operation finishes.
          </p>
        </div>
      </section>
    </div>
  );
}
