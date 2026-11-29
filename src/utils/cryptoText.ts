import type {
  EncryptedTextMetadata,
  TextDecryptResult,
  TextEncryptResult,
} from '../types/security';
import {
  assertWebCryptoAvailable,
  base64ToUint8Array,
  deriveAes256GcmKey,
  GCM_TAG_LENGTH_BITS,
  generateRandomBytes,
  IV_LENGTH_BYTES,
  MAX_PBKDF2_ITERATIONS,
  MIN_PBKDF2_ITERATIONS,
  SALT_LENGTH_BYTES,
  uint8ArrayToBase64,
} from './cryptoCommon';

const ARMOR_HEADER = '-----BEGIN SECURE3 ENCRYPTED TEXT-----';
const ARMOR_FOOTER = '-----END SECURE3 ENCRYPTED TEXT-----';

function buildTextAad(iterations: number): Uint8Array<ArrayBuffer> {
  const text = `SECURE3_TEXT:v1:AES-256-GCM:PBKDF2-SHA256:${iterations}`;
  const encoded = new TextEncoder().encode(text);
  const buffer = new ArrayBuffer(encoded.byteLength);
  const view = new Uint8Array(buffer);
  view.set(encoded);
  return view;
}

export async function encryptText(
  plaintext: string,
  password: string,
  iterations: number = MIN_PBKDF2_ITERATIONS
): Promise<TextEncryptResult> {
  const subtle = assertWebCryptoAvailable();

  if (!plaintext || plaintext.length === 0) {
    throw new Error('Please enter text to encrypt.');
  }
  if (!password || password.length === 0) {
    throw new Error('Please enter an encryption password.');
  }

  const safeIterations = Math.max(
    MIN_PBKDF2_ITERATIONS,
    Math.min(MAX_PBKDF2_ITERATIONS, Math.floor(iterations))
  );

  const startedAt = performance.now();
  const salt = generateRandomBytes(SALT_LENGTH_BYTES);
  const iv = generateRandomBytes(IV_LENGTH_BYTES);
  const key = await deriveAes256GcmKey(password, salt, safeIterations, ['encrypt']);

  const plaintextEncoded = new TextEncoder().encode(plaintext);
  const aad = buildTextAad(safeIterations);

  const ciphertextBuffer = await subtle.encrypt(
    {
      name: 'AES-GCM',
      iv,
      additionalData: aad,
      tagLength: GCM_TAG_LENGTH_BITS,
    },
    key,
    plaintextEncoded
  );

  const ciphertextBytes = new Uint8Array(ciphertextBuffer);
  const payload: EncryptedTextMetadata = {
    format: 'SECURE3_TEXT',
    version: 1,
    alg: 'AES-256-GCM',
    kdf: 'PBKDF2-SHA256',
    iterations: safeIterations,
    salt: uint8ArrayToBase64(salt),
    iv: uint8ArrayToBase64(iv),
    ciphertext: uint8ArrayToBase64(ciphertextBytes),
  };

  const armored = `${ARMOR_HEADER}\n${JSON.stringify(payload, null, 2)}\n${ARMOR_FOOTER}`;
  const durationMs = Math.round(performance.now() - startedAt);

  return {
    armored,
    metadata: {
      version: payload.version,
      iterations: safeIterations,
      saltBytes: SALT_LENGTH_BYTES,
      ivBytes: IV_LENGTH_BYTES,
      plaintextBytes: plaintextEncoded.byteLength,
      ciphertextBytes: ciphertextBytes.byteLength,
      durationMs,
    },
  };
}

export function parseEncryptedTextPayload(input: string): EncryptedTextMetadata {
  const trimmed = input.trim();
  if (!trimmed) {
    throw new Error('Please paste or load encrypted text to decrypt.');
  }

  let jsonSegment = trimmed;
  if (trimmed.includes(ARMOR_HEADER) || trimmed.includes(ARMOR_FOOTER)) {
    const startIdx = trimmed.indexOf(ARMOR_HEADER);
    const endIdx = trimmed.indexOf(ARMOR_FOOTER);
    if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
      throw new Error(
        'Incomplete Secure3 armored text block. Ensure both BEGIN and END markers are included.'
      );
    }
    jsonSegment = trimmed.slice(startIdx + ARMOR_HEADER.length, endIdx).trim();
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonSegment);
  } catch {
    throw new Error(
      'Invalid encrypted data format. Expected a Secure3 v1 encrypted text block or JSON payload.'
    );
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Encrypted payload metadata is missing or corrupted.');
  }

  const record = parsed as Record<string, unknown>;

  if (record.format !== 'SECURE3_TEXT') {
    throw new Error('Unrecognized encrypted format. Missing SECURE3_TEXT format identifier.');
  }
  if (record.version !== 1) {
    throw new Error(`Unsupported Secure3 text format version: ${String(record.version)}.`);
  }
  if (record.alg !== 'AES-256-GCM') {
    throw new Error(`Unsupported encryption algorithm: ${String(record.alg)}.`);
  }
  if (record.kdf !== 'PBKDF2-SHA256') {
    throw new Error(`Unsupported key derivation function: ${String(record.kdf)}.`);
  }
  if (
    typeof record.iterations !== 'number' ||
    !Number.isInteger(record.iterations) ||
    record.iterations < MIN_PBKDF2_ITERATIONS ||
    record.iterations > MAX_PBKDF2_ITERATIONS
  ) {
    throw new Error('Encrypted metadata contains an invalid PBKDF2 iteration count.');
  }
  if (
    typeof record.salt !== 'string' ||
    typeof record.iv !== 'string' ||
    typeof record.ciphertext !== 'string'
  ) {
    throw new Error('Encrypted metadata is missing required salt, IV, or ciphertext fields.');
  }

  return {
    format: 'SECURE3_TEXT',
    version: 1,
    alg: 'AES-256-GCM',
    kdf: 'PBKDF2-SHA256',
    iterations: record.iterations,
    salt: record.salt,
    iv: record.iv,
    ciphertext: record.ciphertext,
  };
}

export async function decryptText(
  encryptedInput: string,
  password: string
): Promise<TextDecryptResult> {
  const subtle = assertWebCryptoAvailable();

  if (!encryptedInput || !encryptedInput.trim()) {
    throw new Error('Please provide encrypted text to decrypt.');
  }
  if (!password || password.length === 0) {
    throw new Error('Please enter the password used to encrypt this text.');
  }

  const payload = parseEncryptedTextPayload(encryptedInput);
  const salt = base64ToUint8Array(payload.salt);
  const iv = base64ToUint8Array(payload.iv);
  const ciphertext = base64ToUint8Array(payload.ciphertext);

  if (salt.byteLength !== SALT_LENGTH_BYTES) {
    throw new Error('Corrupted encryption metadata: invalid salt length.');
  }
  if (iv.byteLength !== IV_LENGTH_BYTES) {
    throw new Error('Corrupted encryption metadata: invalid initialization vector length.');
  }
  if (ciphertext.byteLength < 16) {
    throw new Error('Corrupted ciphertext: data is too short to contain an AES-GCM authentication tag.');
  }

  const startedAt = performance.now();
  const key = await deriveAes256GcmKey(password, salt, payload.iterations, ['decrypt']);
  const aad = buildTextAad(payload.iterations);

  try {
    const plaintextBuffer = await subtle.decrypt(
      {
        name: 'AES-GCM',
        iv,
        additionalData: aad,
        tagLength: GCM_TAG_LENGTH_BITS,
      },
      key,
      ciphertext
    );

    const plaintext = new TextDecoder('utf-8', { fatal: true }).decode(plaintextBuffer);
    const durationMs = Math.round(performance.now() - startedAt);

    return {
      plaintext,
      metadata: {
        version: payload.version,
        iterations: payload.iterations,
        plaintextBytes: plaintextBuffer.byteLength,
        durationMs,
      },
    };
  } catch {
    throw new Error(
      'Decryption failed. The password is incorrect, or the encrypted data has been modified or corrupted.'
    );
  }
}
