import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileLock2,
  Image as ImageIcon,
  Loader2,
  Lock,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { PasswordField } from '../../components/PasswordField';
import type {
  ActivityModule,
  CryptoProgressUpdate,
  ImageDecryptResult,
  ImageEncryptResult,
  ToastNotification,
} from '../../types/security';
import { formatBytes } from '../../utils/cryptoCommon';
import {
  decryptImageFile,
  encryptImageFile,
  MAX_IMAGE_FILE_SIZE_BYTES,
  validateSourceImageFile,
} from '../../utils/cryptoImage';

interface ImageEncryptionModuleProps {
  pbkdf2Iterations: number;
  onNotify: (type: ToastNotification['type'], title: string, message: string) => void;
  onRecordActivity: (
    module: ActivityModule,
    action: string,
    detail: string,
    outcome?: 'success' | 'error'
  ) => void;
}

type WorkflowMode = 'encrypt' | 'decrypt';

export function ImageEncryptionModule({
  pbkdf2Iterations,
  onNotify,
  onRecordActivity,
}: ImageEncryptionModuleProps) {
  const [mode, setMode] = useState<WorkflowMode>('encrypt');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [sourcePreviewUrl, setSourcePreviewUrl] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<CryptoProgressUpdate | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [encryptResult, setEncryptResult] = useState<ImageEncryptResult | null>(null);
  const [decryptResult, setDecryptResult] = useState<ImageDecryptResult | null>(null);
  const [decryptedPreviewUrl, setDecryptedPreviewUrl] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Clean up object URLs on unmount or replacement
  useEffect(() => {
    return () => {
      if (sourcePreviewUrl) URL.revokeObjectURL(sourcePreviewUrl);
    };
  }, [sourcePreviewUrl]);

  useEffect(() => {
    return () => {
      if (decryptedPreviewUrl) URL.revokeObjectURL(decryptedPreviewUrl);
    };
  }, [decryptedPreviewUrl]);

  const clearResults = () => {
    setEncryptResult(null);
    setDecryptResult(null);
    if (decryptedPreviewUrl) {
      URL.revokeObjectURL(decryptedPreviewUrl);
      setDecryptedPreviewUrl(null);
    }
    setProgress(null);
    setErrorMessage(null);
  };

  const handleSelectFile = (file: File) => {
    clearResults();

    const lower = file.name.toLowerCase();
    const looksEncrypted = lower.endsWith('.sec3img');

    if (looksEncrypted) {
      if (file.size === 0) {
        const msg = 'The selected .sec3img file is empty.';
        setErrorMessage(msg);
        onNotify('error', 'Invalid File', msg);
        return;
      }
      if (file.size > MAX_IMAGE_FILE_SIZE_BYTES + 65_536) {
        const msg = `Encrypted file exceeds the ${formatBytes(MAX_IMAGE_FILE_SIZE_BYTES)} limit.`;
        setErrorMessage(msg);
        onNotify('error', 'File Too Large', msg);
        return;
      }
      setMode('decrypt');
      setSelectedFile(file);
      if (sourcePreviewUrl) {
        URL.revokeObjectURL(sourcePreviewUrl);
        setSourcePreviewUrl(null);
      }
      onNotify('info', 'Encrypted Container Loaded', `Ready to decrypt "${file.name}".`);
      return;
    }

    try {
      validateSourceImageFile(file);
      setMode('encrypt');
      setSelectedFile(file);
      if (sourcePreviewUrl) {
        URL.revokeObjectURL(sourcePreviewUrl);
      }
      setSourcePreviewUrl(URL.createObjectURL(file));
      onNotify('info', 'Image Loaded', `"${file.name}" (${formatBytes(file.size)}) is ready.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unsupported file format.';
      setErrorMessage(msg);
      onNotify('error', 'Unsupported File', msg);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (isProcessing) return;
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) {
      handleSelectFile(dropped);
    }
  };

  const handleEncrypt = async () => {
    setErrorMessage(null);
    setEncryptResult(null);

    if (!selectedFile) {
      const msg = 'Upload a PNG, JPG, JPEG, or WEBP image first.';
      setErrorMessage(msg);
      onNotify('error', 'No Image Selected', msg);
      return;
    }
    if (selectedFile.name.toLowerCase().endsWith('.sec3img')) {
      const msg = 'This file is already a .sec3img encrypted container. Use Decrypt Image instead.';
      setErrorMessage(msg);
      onNotify('error', 'Already Encrypted', msg);
      return;
    }
    if (!password) {
      const msg = 'Enter a password before encrypting the image.';
      setErrorMessage(msg);
      onNotify('error', 'Missing Password', msg);
      return;
    }

    setIsProcessing(true);
    setProgress({ percent: 5, stage: 'Initializing Web Crypto API...' });

    try {
      const result = await encryptImageFile(
        selectedFile,
        password,
        pbkdf2Iterations,
        (update) => setProgress(update)
      );
      setEncryptResult(result);
      onNotify(
        'success',
        'Image Encrypted',
        `Created "${result.encryptedFileName}" (${formatBytes(result.encryptedSize)}).`
      );
      onRecordActivity(
        'Image Encryption',
        'Encrypted image file',
        `${formatBytes(result.originalSize)} · ${result.iterations.toLocaleString()} iterations`,
        'success'
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Image encryption failed.';
      setErrorMessage(msg);
      setProgress(null);
      onNotify('error', 'Encryption Failed', msg);
      onRecordActivity('Image Encryption', 'Image encryption failed', msg, 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDecrypt = async () => {
    setErrorMessage(null);
    setDecryptResult(null);
    if (decryptedPreviewUrl) {
      URL.revokeObjectURL(decryptedPreviewUrl);
      setDecryptedPreviewUrl(null);
    }

    if (!selectedFile) {
      const msg = 'Upload an encrypted .sec3img file first.';
      setErrorMessage(msg);
      onNotify('error', 'No File Selected', msg);
      return;
    }
    if (!password) {
      const msg = 'Enter the password used to encrypt this image.';
      setErrorMessage(msg);
      onNotify('error', 'Missing Password', msg);
      return;
    }

    setIsProcessing(true);
    setProgress({ percent: 5, stage: 'Opening encrypted container...' });

    try {
      const result = await decryptImageFile(selectedFile, password, (update) =>
        setProgress(update)
      );
      setDecryptResult(result);
      setDecryptedPreviewUrl(URL.createObjectURL(result.blob));
      onNotify(
        'success',
        'Image Decrypted',
        `Reconstructed "${result.originalName}" (${formatBytes(result.originalSize)}).`
      );
      onRecordActivity(
        'Image Encryption',
        'Decrypted image file',
        `${result.mimeType} · ${formatBytes(result.originalSize)}`,
        'success'
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Image decryption failed.';
      setErrorMessage(msg);
      setProgress(null);
      onNotify('error', 'Decryption Failed', msg);
      onRecordActivity(
        'Image Encryption',
        'Image decryption failed',
        'Incorrect password or invalid container',
        'error'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const triggerDownload = (blob: Blob, filename: string, label: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onNotify('success', 'Download Started', `Saved "${filename}" (${label}).`);
  };

  const handleTestDecryptDirectly = () => {
    if (!encryptResult) return;
    const encryptedFile = new File([encryptResult.blob], encryptResult.encryptedFileName, {
      type: 'application/octet-stream',
    });
    handleSelectFile(encryptedFile);
  };

  const handleClear = () => {
    setSelectedFile(null);
    setPassword('');
    if (sourcePreviewUrl) {
      URL.revokeObjectURL(sourcePreviewUrl);
      setSourcePreviewUrl(null);
    }
    clearResults();
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-50 [text-wrap:balance]">
            Image Encryption &amp; Decryption
          </h1>
          <p className="mt-1.5 text-sm text-slate-400 max-w-2xl leading-relaxed">
            Encrypt PNG, JPG, JPEG, and WEBP files as lossless binary data into a custom versioned{' '}
            <code className="text-cyan-300">.sec3img</code> container, or decrypt containers back to
            the exact original image bytes.
          </p>
        </div>

        {/* Mode Segmented Control */}
        <div
          className="inline-flex items-center rounded-lg border border-slate-800 bg-[#080E1B] p-1 self-start sm:self-auto"
          role="tablist"
          aria-label="Image encryption workflow mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'encrypt'}
            disabled={isProcessing}
            onClick={() => {
              setMode('encrypt');
              setErrorMessage(null);
            }}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              mode === 'encrypt'
                ? 'bg-blue-600 text-white'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Encrypt Image
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'decrypt'}
            disabled={isProcessing}
            onClick={() => {
              setMode('decrypt');
              setErrorMessage(null);
            }}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              mode === 'decrypt'
                ? 'bg-blue-600 text-white'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Decrypt .sec3img
          </button>
        </div>
      </div>

      {/* Main Workspace */}
      <section className="glass-surface rounded-2xl border border-slate-800/90 p-5 sm:p-7 space-y-6">
        <div className="grid gap-7 lg:grid-cols-2">
          {/* Left: Dropzone & Controls */}
          <div className="space-y-5">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                if (!isProcessing) setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`rounded-xl border border-dashed p-6 text-center transition-colors ${
                isDragging
                  ? 'border-cyan-400 bg-cyan-500/10'
                  : 'border-slate-700 bg-[#070D19] hover:border-slate-600'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept={
                  mode === 'encrypt'
                    ? 'image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp,.sec3img'
                    : '.sec3img,application/octet-stream,image/png,image/jpeg,image/webp'
                }
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) handleSelectFile(file);
                }}
                className="hidden"
              />

              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600/15 border border-blue-500/30 text-cyan-300">
                {mode === 'encrypt' ? (
                  <Upload className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <FileLock2 className="h-5 w-5" aria-hidden="true" />
                )}
              </div>

              <p className="mt-3.5 text-sm font-medium text-slate-100">
                {mode === 'encrypt'
                  ? 'Drop an image here or select from your device'
                  : 'Drop an encrypted .sec3img file or select from your device'}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                PNG, JPG, JPEG, WEBP or .sec3img · Maximum {formatBytes(MAX_IMAGE_FILE_SIZE_BYTES)}{' '}
                · Processed locally
              </p>

              <div className="mt-4">
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-medium text-slate-100 hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{mode === 'encrypt' ? 'Upload Image' : 'Upload Encrypted File'}</span>
                </button>
              </div>
            </div>

            {/* Selected File Metadata */}
            {selectedFile && (
              <div className="rounded-xl border border-slate-800 bg-[#070D19] px-4 py-3.5 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-slate-200 truncate">{selectedFile.name}</span>
                  <span className="font-mono tabular-nums text-cyan-300 shrink-0">
                    {formatBytes(selectedFile.size)}
                  </span>
                </div>
                <p className="text-slate-400 font-mono">
                  Type: {selectedFile.type || 'application/octet-stream (.sec3img)'}
                </p>
              </div>
            )}

            <PasswordField
              id="image-crypto-password"
              label={mode === 'encrypt' ? 'Encryption Password' : 'Decryption Password'}
              value={password}
              onChange={(val) => {
                setPassword(val);
                if (errorMessage) setErrorMessage(null);
              }}
              disabled={isProcessing}
              showStrength={mode === 'encrypt'}
              helperText="Original files are never overwritten or uploaded to any server."
            />

            {/* Primary Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => void handleEncrypt()}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                {isProcessing && mode === 'encrypt' ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Lock className="h-4 w-4" aria-hidden="true" />
                )}
                <span>Encrypt Image</span>
              </button>

              <button
                type="button"
                disabled={isProcessing}
                onClick={() => void handleDecrypt()}
                className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/45 bg-cyan-500/12 px-5 py-2.5 text-sm font-medium text-cyan-200 hover:bg-cyan-500/20 disabled:opacity-50 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                {isProcessing && mode === 'decrypt' ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Unlock className="h-4 w-4" aria-hidden="true" />
                )}
                <span>Decrypt Image</span>
              </button>

              <button
                type="button"
                disabled={isProcessing}
                onClick={handleClear}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/70 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-50 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Clear</span>
              </button>
            </div>
          </div>

          {/* Right: Preview & Output Download Panel */}
          <div className="flex flex-col space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-slate-200">
                {decryptedPreviewUrl
                  ? 'Decrypted Image Preview'
                  : sourcePreviewUrl
                    ? 'Source Image Preview'
                    : 'Preview & Output'}
              </h2>
              {decryptResult && (
                <span className="text-xs font-mono text-emerald-300">
                  {decryptResult.mimeType} · {formatBytes(decryptResult.originalSize)}
                </span>
              )}
            </div>

            <div className="flex-1 min-h-[280px] rounded-xl border border-slate-800 bg-[#050A12] flex items-center justify-center p-4 overflow-hidden">
              {decryptedPreviewUrl ? (
                <img
                  src={decryptedPreviewUrl}
                  alt={decryptResult?.originalName || 'Decrypted image preview'}
                  referrerPolicy="no-referrer"
                  className="max-h-72 max-w-full rounded-lg object-contain"
                />
              ) : sourcePreviewUrl ? (
                <img
                  src={sourcePreviewUrl}
                  alt={selectedFile?.name || 'Uploaded image preview'}
                  referrerPolicy="no-referrer"
                  className="max-h-72 max-w-full rounded-lg object-contain"
                />
              ) : selectedFile && selectedFile.name.toLowerCase().endsWith('.sec3img') ? (
                <div className="text-center space-y-2.5 max-w-xs">
                  <FileLock2 className="h-10 w-10 text-cyan-400 mx-auto" aria-hidden="true" />
                  <p className="text-sm font-medium text-slate-200">Encrypted Binary Container</p>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Image pixels are encrypted with AES-256-GCM. Enter the password and click
                    Decrypt Image to reconstruct and preview the original image.
                  </p>
                </div>
              ) : (
                <div className="text-center space-y-2 max-w-xs">
                  <ImageIcon className="h-9 w-9 text-slate-600 mx-auto" aria-hidden="true" />
                  <p className="text-sm text-slate-400">No image loaded yet</p>
                  <p className="text-xs text-slate-500">
                    Upload a PNG, JPG, JPEG, WEBP, or .sec3img file to begin.
                  </p>
                </div>
              )}
            </div>

            {/* Download Result Panels */}
            {encryptResult && (
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4 space-y-3">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-emerald-100">
                      Encrypted Container Ready: {encryptResult.encryptedFileName}
                    </p>
                    <p className="mt-1 text-xs text-emerald-200/85 font-mono tabular-nums">
                      Original: {formatBytes(encryptResult.originalSize)} · Container:{' '}
                      {formatBytes(encryptResult.encryptedSize)} · {encryptResult.durationMs} ms
                    </p>
                    <p className="mt-1 text-[11px] text-emerald-200/75 font-mono break-all">
                      Source SHA-256: {encryptResult.originalSha256}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      triggerDownload(
                        encryptResult.blob,
                        encryptResult.encryptedFileName,
                        'encrypted binary container'
                      )
                    }
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-500 transition-colors whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Download Encrypted File</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleTestDecryptDirectly}
                    className="inline-flex items-center gap-2 rounded-lg border border-emerald-400/40 px-3.5 py-2 text-xs font-medium text-emerald-100 hover:bg-emerald-500/20 transition-colors whitespace-nowrap"
                  >
                    <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Load Container for Decryption Test</span>
                  </button>
                </div>
              </div>
            )}

            {decryptResult && (
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4 space-y-3">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-emerald-100">
                      Reconstructed Image: {decryptResult.originalName}
                    </p>
                    <p className="mt-1 text-xs text-emerald-200/85 font-mono tabular-nums">
                      Size: {formatBytes(decryptResult.originalSize)} · {decryptResult.mimeType} ·{' '}
                      {decryptResult.durationMs} ms
                    </p>
                    <p className="mt-1 text-[11px] text-emerald-200/75 font-mono break-all">
                      Verified SHA-256: {decryptResult.decryptedSha256}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    triggerDownload(
                      decryptResult.blob,
                      decryptResult.originalName,
                      'reconstructed original image'
                    )
                  }
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-500 transition-colors whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download Decrypted Image</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Processing Progress Bar */}
        {isProcessing && progress && (
          <div className="rounded-xl border border-blue-500/35 bg-blue-500/10 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-blue-100">
              <span className="flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-400" aria-hidden="true" />
                {progress.stage}
              </span>
              <span className="font-mono tabular-nums">{progress.percent}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full bg-cyan-400 transition-all duration-200"
                style={{ width: `${progress.percent}%` }}
              />
            </div>
          </div>
        )}

        {/* Error Alert */}
        {errorMessage && !isProcessing && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3.5 text-sm text-rose-100"
          >
            <AlertCircle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-medium text-rose-200">Image operation failed</p>
              <p className="mt-0.5 text-xs text-rose-200/90 leading-relaxed">{errorMessage}</p>
            </div>
          </div>
        )}
      </section>

      {/* Container Format Summary */}
      <section className="border-t border-slate-800/80 pt-6 grid gap-6 md:grid-cols-3 text-sm">
        <div>
          <h2 className="font-semibold text-slate-200">Bit-Exact Lossless Preservation</h2>
          <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
            Images are read via the File API as raw binary buffers—never re-encoded on a canvas—so
            decrypted files produce the exact same SHA-256 hash as the original image.
          </p>
        </div>
        <div>
          <h2 className="font-semibold text-slate-200">Custom .sec3img Binary Format</h2>
          <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
            Starts with magic bytes <code className="text-slate-300">SEC3IMG\0</code>, format
            version, length-prefixed JSON metadata (filename, MIME, salt, IV, iterations), and raw
            AES-256-GCM ciphertext authenticated with header AAD.
          </p>
        </div>
        <div>
          <h2 className="font-semibold text-slate-200">Strict Signature Validation</h2>
          <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
            Verifies PNG, JPEG, and WEBP magic bytes before encryption and after decryption,
            preventing disguised or corrupted files from being rendered.
          </p>
        </div>
      </section>
    </div>
  );
}
