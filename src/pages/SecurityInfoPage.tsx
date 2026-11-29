import { MessageSquareText } from 'lucide-react';

interface SecurityInfoPageProps {
  onOpenAssistant: () => void;
}

const TOPICS = [
  {
    id: 'encryption',
    title: '01. What is encryption?',
    body: 'Encryption is the mathematical process of transforming readable information (plaintext) into an unreadable form (ciphertext) using an algorithm and a secret key. Even if an unauthorized person intercepts the encrypted text or file, they cannot recover the original content without the matching key.',
    takeaway: 'Goal: Confidentiality of messages and files at rest or in transit.',
  },
  {
    id: 'decryption',
    title: '02. What is decryption?',
    body: 'Decryption reverses encryption by taking the ciphertext, its stored public parameters (such as salt, initialization vector, and iteration count), and the secret password to reconstruct the exact original plaintext or binary file. With authenticated encryption, decryption also verifies that the data was never modified.',
    takeaway: 'Goal: Lossless recovery with cryptographic verification of authenticity.',
  },
  {
    id: 'aes-256-gcm',
    title: '03. What is AES-256-GCM?',
    body: 'AES-256-GCM stands for Advanced Encryption Standard with a 256-bit key operating in Galois/Counter Mode. Unlike older cipher modes that only scramble data, GCM provides Authenticated Encryption with Associated Data (AEAD). It produces a 128-bit authentication tag alongside the ciphertext so any tampering with the ciphertext or metadata causes decryption to reject immediately.',
    takeaway: 'Why Secure3 uses it: Fast hardware-accelerated confidentiality plus built-in tamper detection.',
  },
  {
    id: 'pbkdf2',
    title: '04. What is PBKDF2?',
    body: 'Humans remember passwords, not random 256-bit binary keys. PBKDF2 (Password-Based Key Derivation Function 2) converts a password into a fixed-length cryptographic key by repeatedly applying HMAC-SHA256. Secure3 runs at least 600,000 iterations (aligning with modern OWASP recommendations), intentionally slowing down offline brute-force attacks while taking only a fraction of a second for legitimate users.',
    takeaway: 'Why iterations matter: Every password guess an attacker attempts must repeat all 600,000+ hash rounds.',
  },
  {
    id: 'salt',
    title: '05. What is a salt?',
    body: 'A salt is a cryptographically random value (16 bytes / 128 bits in Secure3) generated fresh for every single encryption and mixed with your password inside PBKDF2. Because the salt is unique every time, encrypting the exact same text with the same password produces a completely different derived key and ciphertext—defeating precomputed rainbow tables.',
    takeaway: 'Important: A salt is not secret; it is stored safely in the encrypted header so decryption can re-derive the same key.',
  },
  {
    id: 'iv',
    title: '06. What is an initialization vector (IV)?',
    body: 'An Initialization Vector (also called a nonce in AES-GCM) is a random 12-byte (96-bit) value supplied to the cipher alongside the key. It ensures that identical plaintext blocks never produce identical ciphertext patterns. Reusing an IV with the same AES-GCM key is catastrophically insecure, which is why Secure3 generates a brand-new random salt and 12-byte IV via crypto.getRandomValues on every encryption.',
    takeaway: 'Rule: Never reuse a key + IV pair; generate fresh randomness every time.',
  },
  {
    id: 'password-security',
    title: '07. Why is password security important?',
    body: 'Even the strongest cipher in the world cannot protect data locked with a predictable password like "password123". Because PBKDF2 derives the encryption key directly from your password, password entropy determines the real-world difficulty of an offline guessing attack. Long, unique passphrases (14+ characters or four unrelated random words) dramatically increase search space.',
    takeaway: 'Best practice: Use a password manager, avoid reusing passwords, and never share passwords with AI tools.',
  },
  {
    id: 'keyboard-privacy',
    title: '08. Why is keyboard privacy important?',
    body: 'Every password, private message, and financial credential begins at the keyboard. Malicious keyloggers abuse operating-system hooks or browser extensions to capture keystrokes silently across unrelated applications. Secure3 replaces the legacy keylogger concept with a strictly scoped, consent-based Keyboard Activity Tester that only observes events inside one visible input box when explicitly activated.',
    takeaway: 'Defensive principle: Audit browser extensions, keep OS permissions minimal, and distrust background input hooks.',
  },
];

export function SecurityInfoPage({ onOpenAssistant }: SecurityInfoPageProps) {
  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-50 [text-wrap:balance]">
            Security Information &amp; Cryptography Guide
          </h1>
          <p className="mt-1.5 text-sm text-slate-400 max-w-2xl leading-relaxed">
            Clear explanations and architectural diagrams of the cryptographic standards and privacy
            safeguards powering Secure3 System.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenAssistant}
          className="inline-flex items-center gap-2 rounded-lg border border-blue-500/40 bg-blue-600/15 px-4 py-2.5 text-xs font-medium text-cyan-200 hover:bg-blue-600/25 transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <MessageSquareText className="h-4 w-4 text-cyan-400" aria-hidden="true" />
          <span>Ask Assistant a Question</span>
        </button>
      </div>

      {/* Diagram 1: AES-256-GCM + PBKDF2 Pipeline */}
      <section className="glass-surface rounded-2xl border border-slate-800/90 p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            AES-256-GCM Authenticated Encryption Pipeline
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            How Secure3 turns your password and random entropy into tamper-evident ciphertext inside
            the browser Web Crypto API
          </p>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#050A12] p-4">
          <svg
            viewBox="0 0 920 230"
            className="w-full min-w-[680px] h-auto"
            role="img"
            aria-label="Diagram showing Password and 16-byte Salt entering PBKDF2-SHA256 for 600,000 iterations to derive a 256-bit AES key, which combines with a 12-byte random IV, AAD metadata header, and plaintext inside AES-256-GCM to produce Ciphertext and a 128-bit Authentication Tag"
          >
            <defs>
              <marker
                id="arrow-cyan"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#22D3EE" />
              </marker>
            </defs>

            {/* Input Nodes */}
            <rect x="16" y="22" width="150" height="46" rx="8" fill="#0D182C" stroke="#334155" />
            <text x="91" y="42" textAnchor="middle" fill="#F1F5F9" fontSize="12" fontWeight="600">
              User Password
            </text>
            <text x="91" y="58" textAnchor="middle" fill="#94A3B8" fontSize="10">
              Never stored
            </text>

            <rect x="16" y="88" width="150" height="46" rx="8" fill="#0D182C" stroke="#0E7490" />
            <text x="91" y="108" textAnchor="middle" fill="#67E8F9" fontSize="12" fontWeight="600">
              Random Salt
            </text>
            <text x="91" y="124" textAnchor="middle" fill="#94A3B8" fontSize="10">
              16 bytes (CSPRNG)
            </text>

            <rect x="16" y="158" width="150" height="50" rx="8" fill="#0D182C" stroke="#334155" />
            <text x="91" y="179" textAnchor="middle" fill="#F1F5F9" fontSize="12" fontWeight="600">
              Plaintext / Image
            </text>
            <text x="91" y="196" textAnchor="middle" fill="#94A3B8" fontSize="10">
              UTF-8 or Raw Binary
            </text>

            {/* Arrows to PBKDF2 */}
            <line
              x1="166"
              y1="45"
              x2="224"
              y2="68"
              stroke="#22D3EE"
              strokeWidth="1.5"
              markerEnd="url(#arrow-cyan)"
            />
            <line
              x1="166"
              y1="111"
              x2="224"
              y2="88"
              stroke="#22D3EE"
              strokeWidth="1.5"
              markerEnd="url(#arrow-cyan)"
            />

            {/* PBKDF2 Box */}
            <rect x="230" y="42" width="175" height="72" rx="10" fill="#10203D" stroke="#2563EB" />
            <text x="317" y="68" textAnchor="middle" fill="#E0F2FE" fontSize="12" fontWeight="600">
              PBKDF2-SHA256
            </text>
            <text x="317" y="86" textAnchor="middle" fill="#93C5FD" fontSize="11">
              600,000+ Iterations
            </text>
            <text x="317" y="102" textAnchor="middle" fill="#94A3B8" fontSize="10">
              Derives 256-bit Key
            </text>

            {/* Random IV + AAD Node */}
            <rect x="230" y="142" width="175" height="66" rx="10" fill="#0D182C" stroke="#0E7490" />
            <text x="317" y="166" textAnchor="middle" fill="#67E8F9" fontSize="12" fontWeight="600">
              12B Random IV + AAD
            </text>
            <text x="317" y="184" textAnchor="middle" fill="#94A3B8" fontSize="10">
              Binds format header &amp;
            </text>
            <text x="317" y="198" textAnchor="middle" fill="#94A3B8" fontSize="10">
              metadata to GCM tag
            </text>

            {/* Arrows to AES-GCM */}
            <line
              x1="405"
              y1="78"
              x2="474"
              y2="106"
              stroke="#22D3EE"
              strokeWidth="1.5"
              markerEnd="url(#arrow-cyan)"
            />
            <line
              x1="405"
              y1="175"
              x2="474"
              y2="136"
              stroke="#22D3EE"
              strokeWidth="1.5"
              markerEnd="url(#arrow-cyan)"
            />
            <path
              d="M 166 200 L 436 200 L 436 150 L 474 150"
              fill="none"
              stroke="#64748B"
              strokeWidth="1.5"
              strokeDasharray="4 3"
              markerEnd="url(#arrow-cyan)"
            />

            {/* AES-256-GCM Engine */}
            <rect
              x="480"
              y="76"
              width="175"
              height="92"
              rx="12"
              fill="#0D253F"
              stroke="#06B6D4"
              strokeWidth="1.5"
            />
            <text x="567" y="108" textAnchor="middle" fill="#ECFEFF" fontSize="13" fontWeight="700">
              AES-256-GCM
            </text>
            <text x="567" y="128" textAnchor="middle" fill="#A5F3FC" fontSize="10.5">
              Authenticated Cipher
            </text>
            <text x="567" y="146" textAnchor="middle" fill="#94A3B8" fontSize="10">
              Web Crypto SubtleCrypto
            </text>

            {/* Arrow to Output */}
            <line
              x1="655"
              y1="122"
              x2="704"
              y2="122"
              stroke="#22D3EE"
              strokeWidth="1.5"
              markerEnd="url(#arrow-cyan)"
            />

            {/* Versioned Output Container */}
            <rect x="710" y="54" width="194" height="136" rx="12" fill="#0B192C" stroke="#10B981" />
            <text x="807" y="78" textAnchor="middle" fill="#6EE7B7" fontSize="12" fontWeight="600">
              Versioned Container
            </text>
            <line x1="726" y1="88" x2="888" y2="88" stroke="#1E293B" />
            <text x="807" y="108" textAnchor="middle" fill="#CBD5E1" fontSize="10.5">
              Format Version + Metadata
            </text>
            <text x="807" y="128" textAnchor="middle" fill="#CBD5E1" fontSize="10.5">
              Salt (16B) + IV (12B)
            </text>
            <text x="807" y="148" textAnchor="middle" fill="#93C5FD" fontSize="10.5">
              Encrypted Ciphertext
            </text>
            <text x="807" y="168" textAnchor="middle" fill="#34D399" fontSize="10.5">
              128-bit GCM Auth Tag
            </text>
          </svg>
        </div>
      </section>

      {/* Diagram 2: Binary Image Container Layout */}
      <section className="glass-surface rounded-2xl border border-slate-800/90 p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            Custom <code className="text-cyan-300">.sec3img</code> Binary File Layout
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Exact byte structure used by Module 2 to preserve original image filenames, MIME types,
            and lossless binary payloads
          </p>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#050A12] p-4">
          <svg
            viewBox="0 0 900 115"
            className="w-full min-w-[660px] h-auto"
            role="img"
            aria-label="Binary layout of .sec3img file: 8-byte Magic SEC3IMG null-terminated, 1-byte Version 0x01, 4-byte Uint32 Big Endian header length, variable UTF-8 JSON metadata header, followed by raw AES-256-GCM ciphertext and 16-byte authentication tag"
          >
            <rect x="10" y="18" width="120" height="58" rx="6" fill="#10203D" stroke="#3B82F6" />
            <text x="70" y="42" textAnchor="middle" fill="#E0F2FE" fontSize="11" fontWeight="600">
              Magic (8B)
            </text>
            <text x="70" y="60" textAnchor="middle" fill="#93C5FD" fontSize="10">
              SEC3IMG\0
            </text>

            <rect x="138" y="18" width="84" height="58" rx="6" fill="#10203D" stroke="#3B82F6" />
            <text x="180" y="42" textAnchor="middle" fill="#E0F2FE" fontSize="11" fontWeight="600">
              Ver (1B)
            </text>
            <text x="180" y="60" textAnchor="middle" fill="#93C5FD" fontSize="10">
              0x01
            </text>

            <rect x="230" y="18" width="118" height="58" rx="6" fill="#10203D" stroke="#3B82F6" />
            <text x="289" y="42" textAnchor="middle" fill="#E0F2FE" fontSize="11" fontWeight="600">
              MetaLen (4B)
            </text>
            <text x="289" y="60" textAnchor="middle" fill="#93C5FD" fontSize="10">
              Uint32 BE
            </text>

            <rect x="356" y="18" width="234" height="58" rx="6" fill="#0D253F" stroke="#06B6D4" />
            <text x="473" y="42" textAnchor="middle" fill="#ECFEFF" fontSize="11" fontWeight="600">
              UTF-8 JSON Metadata
            </text>
            <text x="473" y="60" textAnchor="middle" fill="#A5F3FC" fontSize="10">
              salt · iv · iterations · name · mime
            </text>

            <rect x="598" y="18" width="292" height="58" rx="6" fill="#0B1F1C" stroke="#10B981" />
            <text x="744" y="42" textAnchor="middle" fill="#D1FAE5" fontSize="11" fontWeight="600">
              Raw AES-256-GCM Ciphertext + 16B Tag
            </text>
            <text x="744" y="60" textAnchor="middle" fill="#6EE7B7" fontSize="10">
              Exact encrypted image binary bytes
            </text>

            {/* AAD Bracket */}
            <path
              d="M 14 86 L 14 96 L 586 96 L 586 86"
              fill="none"
              stroke="#22D3EE"
              strokeWidth="1.3"
            />
            <text x="300" y="110" textAnchor="middle" fill="#67E8F9" fontSize="10.5">
              Entire prefix authenticated as AES-GCM Additional Authenticated Data (AAD)
            </text>
          </svg>
        </div>
      </section>

      {/* 8 Educational Topics Grid */}
      <section className="grid gap-5 md:grid-cols-2">
        {TOPICS.map((topic) => (
          <article
            key={topic.id}
            id={topic.id}
            className="glass-surface rounded-2xl border border-slate-800/90 p-6 flex flex-col justify-between space-y-4"
          >
            <div className="space-y-2.5">
              <h2 className="text-base font-semibold text-slate-100">{topic.title}</h2>
              <p className="text-sm text-slate-300 leading-relaxed">{topic.body}</p>
            </div>
            <p className="pt-3 border-t border-slate-800/70 text-xs text-cyan-300 font-medium">
              {topic.takeaway}
            </p>
          </article>
        ))}
      </section>
    </div>
  );
}
