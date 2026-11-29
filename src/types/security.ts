export type PageId =
  | 'dashboard'
  | 'text-encryption'
  | 'image-encryption'
  | 'keyboard-tester'
  | 'security-info'
  | 'about'
  | 'settings';

export type ActivityModule = 'Text Encryption' | 'Image Encryption' | 'Keyboard Tester' | 'System';

export interface ActivityEntry {
  id: string;
  timestamp: string;
  module: ActivityModule;
  action: string;
  detail: string;
  outcome: 'success' | 'error';
}

export interface SecuritySettings {
  enableActivityLog: boolean;
  pbkdf2Iterations: number;
}

export interface ToastNotification {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  message: string;
}

export interface EncryptedTextMetadata {
  format: 'SECURE3_TEXT';
  version: 1;
  alg: 'AES-256-GCM';
  kdf: 'PBKDF2-SHA256';
  iterations: number;
  salt: string;
  iv: string;
  ciphertext: string;
}

export interface TextEncryptResult {
  armored: string;
  metadata: {
    version: number;
    iterations: number;
    saltBytes: number;
    ivBytes: number;
    plaintextBytes: number;
    ciphertextBytes: number;
    durationMs: number;
  };
}

export interface TextDecryptResult {
  plaintext: string;
  metadata: {
    version: number;
    iterations: number;
    plaintextBytes: number;
    durationMs: number;
  };
}

export type SupportedImageMime = 'image/png' | 'image/jpeg' | 'image/webp';

export interface EncryptedImageHeader {
  alg: 'AES-256-GCM';
  kdf: 'PBKDF2-SHA256';
  iterations: number;
  salt: string;
  iv: string;
  originalName: string;
  mimeType: SupportedImageMime;
  originalSize: number;
}

export interface ImageEncryptResult {
  blob: Blob;
  encryptedFileName: string;
  encryptedSize: number;
  originalSize: number;
  originalSha256: string;
  iterations: number;
  durationMs: number;
}

export interface ImageDecryptResult {
  blob: Blob;
  originalName: string;
  mimeType: SupportedImageMime;
  originalSize: number;
  decryptedSha256: string;
  iterations: number;
  durationMs: number;
}

export interface CryptoProgressUpdate {
  percent: number;
  stage: string;
}

export interface KeystrokeRecord {
  id: number;
  key: string;
  code: string;
  timestamp: string;
  modifiers: string[];
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}
