import type {
  CryptoProgressUpdate,
  EncryptedImageHeader,
  ImageDecryptResult,
  ImageEncryptResult,
  SupportedImageMime,
} from '../types/security';
import {
  assertWebCryptoAvailable,
  base64ToUint8Array,
  deriveAes256GcmKey,
  formatBytes,
  GCM_TAG_LENGTH_BITS,
  generateRandomBytes,
  IV_LENGTH_BYTES,
  MAX_PBKDF2_ITERATIONS,
  MIN_PBKDF2_ITERATIONS,
  SALT_LENGTH_BYTES,
  sanitizeDownloadFileName,
  sha256Hex,
  uint8ArrayToBase64,
  yieldToMainThread,
} from './cryptoCommon';

// Magic bytes: "SEC3IMG\0" (8 bytes)
const MAGIC_BYTES = new Uint8Array([0x53, 0x45, 0x43, 0x33, 0x49, 0x4d, 0x47, 0x00]);
const FORMAT_VERSION = 1;
const MAX_HEADER_JSON_BYTES = 16_384;
export const MAX_IMAGE_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB

export const SUPPORTED_IMAGE_MIMES: readonly SupportedImageMime[] = [
  'image/png',
  'image/jpeg',
  'image/webp',
];

const SUPPORTED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'];

export function isSupportedImageMime(mime: string): mime is SupportedImageMime {
  return (SUPPORTED_IMAGE_MIMES as readonly string[]).includes(mime);
}

/**
 * Inspects file magic bytes to verify genuine PNG, JPEG, or WEBP binary signatures.
 */
export function detectImageMimeFromBytes(buffer: ArrayBuffer): SupportedImageMime | null {
  if (buffer.byteLength < 12) return null;
  const bytes = new Uint8Array(buffer, 0, 12);

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }

  // WEBP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }

  return null;
}

export function validateSourceImageFile(file: File): void {
  if (!file) {
    throw new Error('No image file selected.');
  }
  if (file.size === 0) {
    throw new Error('The selected file is empty.');
  }
  if (file.size > MAX_IMAGE_FILE_SIZE_BYTES) {
    throw new Error(
      `Image file exceeds the ${formatBytes(MAX_IMAGE_FILE_SIZE_BYTES)} browser safety limit.`
    );
  }
  const lowerName = file.name.toLowerCase();
  const hasSupportedExt = SUPPORTED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  if (!isSupportedImageMime(file.type) && !hasSupportedExt) {
    throw new Error(
      'Unsupported image format. Please upload a PNG, JPG, JPEG, or WEBP image.'
    );
  }
}

export async function encryptImageFile(
  file: File,
  password: string,
  iterations: number = MIN_PBKDF2_ITERATIONS,
  onProgress?: (update: CryptoProgressUpdate) => void
): Promise<ImageEncryptResult> {
  const subtle = assertWebCryptoAvailable();
  validateSourceImageFile(file);

  if (!password || password.length === 0) {
    throw new Error('Please enter a password before encrypting the image.');
  }

  const safeIterations = Math.max(
    MIN_PBKDF2_ITERATIONS,
    Math.min(MAX_PBKDF2_ITERATIONS, Math.floor(iterations))
  );

  const startedAt = performance.now();

  onProgress?.({ percent: 12, stage: 'Reading image binary data...' });
  await yieldToMainThread();
  const rawBuffer = await file.arrayBuffer();

  const detectedMime = detectImageMimeFromBytes(rawBuffer);
  if (!detectedMime) {
    throw new Error(
      'The uploaded file does not have a valid PNG, JPEG, or WEBP binary signature.'
    );
  }

  onProgress?.({ percent: 26, stage: 'Computing SHA-256 fingerprint...' });
  await yieldToMainThread();
  const originalSha256 = await sha256Hex(rawBuffer);

  onProgress?.({
    percent: 42,
    stage: `Deriving 256-bit key (${safeIterations.toLocaleString()} PBKDF2 rounds)...`,
  });
  await yieldToMainThread();

  const salt = generateRandomBytes(SALT_LENGTH_BYTES);
  const iv = generateRandomBytes(IV_LENGTH_BYTES);
  const key = await deriveAes256GcmKey(password, salt, safeIterations, ['encrypt']);

  onProgress?.({ percent: 72, stage: 'Encrypting binary payload with AES-256-GCM...' });
  await yieldToMainThread();

  const safeOriginalName = sanitizeDownloadFileName(file.name, 'image.bin');
  const headerObj: EncryptedImageHeader = {
    alg: 'AES-256-GCM',
    kdf: 'PBKDF2-SHA256',
    iterations: safeIterations,
    salt: uint8ArrayToBase64(salt),
    iv: uint8ArrayToBase64(iv),
    originalName: safeOriginalName,
    mimeType: detectedMime,
    originalSize: rawBuffer.byteLength,
  };

  const headerJsonBytes = new TextEncoder().encode(JSON.stringify(headerObj));
  if (headerJsonBytes.byteLength > MAX_HEADER_JSON_BYTES) {
    throw new Error('Encrypted metadata header exceeds maximum permitted size.');
  }

  // Binary container prefix: [8B magic][1B version][4B uint32 BE metaLen][metaJson]
  const prefixLength = MAGIC_BYTES.byteLength + 1 + 4 + headerJsonBytes.byteLength;
  const prefixBuffer = new ArrayBuffer(prefixLength);
  const prefixBytes = new Uint8Array(prefixBuffer);
  const prefixView = new DataView(prefixBuffer);

  prefixBytes.set(MAGIC_BYTES, 0);
  prefixView.setUint8(8, FORMAT_VERSION);
  prefixView.setUint32(9, headerJsonBytes.byteLength, false);
  prefixBytes.set(headerJsonBytes, 13);

  // Bind the entire binary container header as AES-GCM Additional Authenticated Data (AAD)
  const ciphertextBuffer = await subtle.encrypt(
    {
      name: 'AES-GCM',
      iv,
      additionalData: prefixBytes,
      tagLength: GCM_TAG_LENGTH_BITS,
    },
    key,
    rawBuffer
  );

  onProgress?.({ percent: 92, stage: 'Packaging versioned .sec3img binary container...' });
  await yieldToMainThread();

  const blob = new Blob([prefixBytes, ciphertextBuffer], {
    type: 'application/octet-stream',
  });

  const baseName = safeOriginalName.replace(/\.[^.]+$/, '') || 'encrypted_image';
  const encryptedFileName = `${baseName}.sec3img`;
  const durationMs = Math.round(performance.now() - startedAt);

  onProgress?.({ percent: 100, stage: 'Encryption complete.' });

  return {
    blob,
    encryptedFileName,
    encryptedSize: blob.size,
    originalSize: rawBuffer.byteLength,
    originalSha256,
    iterations: safeIterations,
    durationMs,
  };
}

export function inspectEncryptedImageContainer(buffer: ArrayBuffer): {
  header: EncryptedImageHeader;
  prefixBytes: Uint8Array<ArrayBuffer>;
  ciphertextBytes: Uint8Array<ArrayBuffer>;
} {
  if (buffer.byteLength < 13 + 16) {
    throw new Error('File is too small to be a valid Secure3 encrypted image (.sec3img).');
  }

  const allBytes = new Uint8Array(buffer);
  for (let i = 0; i < MAGIC_BYTES.length; i++) {
    if (allBytes[i] !== MAGIC_BYTES[i]) {
      throw new Error(
        'Unrecognized file format. Please upload a valid .sec3img file encrypted with Secure3 System.'
      );
    }
  }

  const view = new DataView(buffer);
  const version = view.getUint8(8);
  if (version !== FORMAT_VERSION) {
    throw new Error(`Unsupported .sec3img container version: ${version}.`);
  }

  const metaLen = view.getUint32(9, false);
  if (metaLen < 2 || metaLen > MAX_HEADER_JSON_BYTES || 13 + metaLen >= buffer.byteLength) {
    throw new Error('Encrypted file header length is corrupted or out of bounds.');
  }

  const headerSlice = allBytes.subarray(13, 13 + metaLen);
  let parsed: unknown;
  try {
    const headerText = new TextDecoder('utf-8', { fatal: true }).decode(headerSlice);
    parsed = JSON.parse(headerText);
  } catch {
    throw new Error('Encrypted file metadata header is unreadable or corrupted.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Missing metadata in encrypted image file.');
  }

  const record = parsed as Record<string, unknown>;
  if (record.alg !== 'AES-256-GCM' || record.kdf !== 'PBKDF2-SHA256') {
    throw new Error('Unsupported cryptographic parameters in encrypted image file.');
  }
  if (
    typeof record.iterations !== 'number' ||
    !Number.isInteger(record.iterations) ||
    record.iterations < MIN_PBKDF2_ITERATIONS ||
    record.iterations > MAX_PBKDF2_ITERATIONS
  ) {
    throw new Error('Invalid PBKDF2 iteration count in encrypted image metadata.');
  }
  if (
    typeof record.salt !== 'string' ||
    typeof record.iv !== 'string' ||
    typeof record.originalName !== 'string' ||
    typeof record.mimeType !== 'string' ||
    typeof record.originalSize !== 'number'
  ) {
    throw new Error('Encrypted image metadata is missing required fields.');
  }
  if (!isSupportedImageMime(record.mimeType)) {
    throw new Error(
      `Unsupported MIME type "${record.mimeType}" in encrypted container. Only PNG, JPEG, and WEBP are allowed.`
    );
  }

  const prefixLength = 13 + metaLen;
  const prefixBuffer = buffer.slice(0, prefixLength);
  const ciphertextBuffer = buffer.slice(prefixLength);

  if (ciphertextBuffer.byteLength < 16) {
    throw new Error('Encrypted image payload is truncated or corrupted.');
  }

  return {
    header: {
      alg: 'AES-256-GCM',
      kdf: 'PBKDF2-SHA256',
      iterations: record.iterations,
      salt: record.salt,
      iv: record.iv,
      originalName: sanitizeDownloadFileName(record.originalName, 'decrypted_image'),
      mimeType: record.mimeType,
      originalSize: record.originalSize,
    },
    prefixBytes: new Uint8Array(prefixBuffer),
    ciphertextBytes: new Uint8Array(ciphertextBuffer),
  };
}

export async function decryptImageFile(
  file: File,
  password: string,
  onProgress?: (update: CryptoProgressUpdate) => void
): Promise<ImageDecryptResult> {
  const subtle = assertWebCryptoAvailable();

  if (!file) {
    throw new Error('Please upload an encrypted .sec3img file.');
  }
  if (file.size === 0) {
    throw new Error('The uploaded file is empty.');
  }
  if (file.size > MAX_IMAGE_FILE_SIZE_BYTES + 65_536) {
    throw new Error('Encrypted file exceeds the maximum supported browser processing limit.');
  }
  if (!password || password.length === 0) {
    throw new Error('Please enter the decryption password.');
  }

  const startedAt = performance.now();

  onProgress?.({ percent: 15, stage: 'Reading encrypted container...' });
  await yieldToMainThread();
  const fileBuffer = await file.arrayBuffer();

  onProgress?.({ percent: 30, stage: 'Validating container header and metadata...' });
  await yieldToMainThread();
  const { header, prefixBytes, ciphertextBytes } = inspectEncryptedImageContainer(fileBuffer);

  const salt = base64ToUint8Array(header.salt);
  const iv = base64ToUint8Array(header.iv);

  if (salt.byteLength !== SALT_LENGTH_BYTES || iv.byteLength !== IV_LENGTH_BYTES) {
    throw new Error('Corrupted salt or IV length in encrypted image header.');
  }

  onProgress?.({
    percent: 48,
    stage: `Deriving 256-bit key (${header.iterations.toLocaleString()} PBKDF2 rounds)...`,
  });
  await yieldToMainThread();

  const key = await deriveAes256GcmKey(password, salt, header.iterations, ['decrypt']);

  onProgress?.({ percent: 76, stage: 'Decrypting and authenticating binary image data...' });
  await yieldToMainThread();

  let decryptedBuffer: ArrayBuffer;
  try {
    decryptedBuffer = await subtle.decrypt(
      {
        name: 'AES-GCM',
        iv,
        additionalData: prefixBytes,
        tagLength: GCM_TAG_LENGTH_BITS,
      },
      key,
      ciphertextBytes
    );
  } catch {
    throw new Error(
      'Decryption failed. The password is incorrect, or the encrypted .sec3img file is corrupted.'
    );
  }

  onProgress?.({ percent: 92, stage: 'Verifying reconstructed image integrity...' });
  await yieldToMainThread();

  const verifiedMime = detectImageMimeFromBytes(decryptedBuffer);
  if (!verifiedMime) {
    throw new Error(
      'Decrypted data does not match a valid PNG, JPEG, or WEBP image signature.'
    );
  }

  const decryptedSha256 = await sha256Hex(decryptedBuffer);
  const blob = new Blob([decryptedBuffer], { type: header.mimeType });
  const durationMs = Math.round(performance.now() - startedAt);

  onProgress?.({ percent: 100, stage: 'Decryption complete.' });

  return {
    blob,
    originalName: header.originalName,
    mimeType: header.mimeType,
    originalSize: decryptedBuffer.byteLength,
    decryptedSha256,
    iterations: header.iterations,
    durationMs,
  };
}
