export const MIN_PBKDF2_ITERATIONS = 600_000;
export const MAX_PBKDF2_ITERATIONS = 5_000_000;
export const SALT_LENGTH_BYTES = 16;
export const IV_LENGTH_BYTES = 12;
export const AES_KEY_LENGTH_BITS = 256;
export const GCM_TAG_LENGTH_BITS = 128;

export function assertWebCryptoAvailable(): SubtleCrypto {
  if (
    typeof window === 'undefined' ||
    !window.crypto ||
    !window.crypto.subtle ||
    typeof window.crypto.getRandomValues !== 'function'
  ) {
    throw new Error(
      'Web Crypto API is unavailable in this browser context. Please use a modern browser over HTTPS or localhost.'
    );
  }
  return window.crypto.subtle;
}

export function generateRandomBytes(length: number): Uint8Array<ArrayBuffer> {
  assertWebCryptoAvailable();
  const buffer = new ArrayBuffer(length);
  const bytes = new Uint8Array(buffer);
  window.crypto.getRandomValues(bytes);
  return bytes;
}

export function uint8ArrayToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  const chunks: string[] = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    chunks.push(String.fromCharCode(...slice));
  }
  return btoa(chunks.join(''));
}

export function base64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  if (typeof base64 !== 'string' || !base64.trim()) {
    throw new Error('Missing Base64 encoded data.');
  }
  const normalized = base64.replace(/\s+/g, '');
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(normalized) || normalized.length % 4 !== 0) {
    throw new Error('Encrypted data contains invalid Base64 characters.');
  }
  try {
    const binary = atob(normalized);
    const buffer = new ArrayBuffer(binary.length);
    const bytes = new Uint8Array(buffer);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    throw new Error('Unable to decode Base64 payload from encrypted data.');
  }
}

export async function deriveAes256GcmKey(
  password: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number,
  usage: KeyUsage[]
): Promise<CryptoKey> {
  const subtle = assertWebCryptoAvailable();

  if (!password) {
    throw new Error('Password cannot be empty.');
  }
  if (iterations < MIN_PBKDF2_ITERATIONS || iterations > MAX_PBKDF2_ITERATIONS) {
    throw new Error(
      `PBKDF2 iterations must be between ${MIN_PBKDF2_ITERATIONS.toLocaleString()} and ${MAX_PBKDF2_ITERATIONS.toLocaleString()}.`
    );
  }

  const encoder = new TextEncoder();
  const keyMaterial = await subtle.importKey(
    'raw',
    encoder.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    {
      name: 'AES-GCM',
      length: AES_KEY_LENGTH_BITS,
    },
    false,
    usage
  );
}

export async function sha256Hex(buffer: ArrayBuffer): Promise<string> {
  const subtle = assertWebCryptoAvailable();
  const digest = await subtle.digest('SHA-256', buffer);
  const bytes = new Uint8Array(digest);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB'];
  let value = bytes / 1024;
  let unitIdx = 0;
  while (value >= 1024 && unitIdx < units.length - 1) {
    value /= 1024;
    unitIdx++;
  }
  return `${value.toFixed(value >= 100 ? 0 : value >= 10 ? 1 : 2)} ${units[unitIdx]}`;
}

export function sanitizeDownloadFileName(rawName: string, fallback: string): string {
  const base = rawName
    .replace(/[\\/:*?"<>|\u0000-\u001F]/g, '_')
    .replace(/^\.+/, '')
    .trim();
  if (!base || base.length > 180) {
    return fallback;
  }
  return base;
}

export interface PasswordStrengthReport {
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Empty' | 'Weak' | 'Fair' | 'Strong' | 'Very Strong';
  guidance: string;
}

export function evaluatePasswordStrength(password: string): PasswordStrengthReport {
  if (!password) {
    return {
      score: 0,
      label: 'Empty',
      guidance: 'Enter a passphrase with at least 12 characters.',
    };
  }

  let points = 0;
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);
  const charClasses = [hasLower, hasUpper, hasDigit, hasSymbol].filter(Boolean).length;

  if (password.length >= 8) points += 1;
  if (password.length >= 12) points += 1;
  if (password.length >= 16) points += 1;
  if (charClasses >= 3) points += 1;
  if (charClasses === 4 && password.length >= 14) points += 1;

  if (password.length < 8 || points <= 1) {
    return {
      score: 1,
      label: 'Weak',
      guidance: 'Use at least 12 characters mixing letters, numbers, and symbols.',
    };
  }
  if (points === 2) {
    return {
      score: 2,
      label: 'Fair',
      guidance: 'Add length or additional character classes to resist brute-force attacks.',
    };
  }
  if (points === 3 || points === 4) {
    return {
      score: 3,
      label: 'Strong',
      guidance: 'Good entropy for PBKDF2-SHA256 key derivation.',
    };
  }
  return {
    score: 4,
    label: 'Very Strong',
    guidance: 'High-entropy passphrase suitable for long-term archival encryption.',
  };
}

export function yieldToMainThread(): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, 16);
  });
}
