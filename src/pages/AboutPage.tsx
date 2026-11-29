import { ArrowRight } from 'lucide-react';
import type { PageId } from '../types/security';

interface AboutPageProps {
  onNavigate: (page: PageId) => void;
}

export function AboutPage({ onNavigate }: AboutPageProps) {
  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-50 [text-wrap:balance]">
          About Secure3 System
        </h1>
        <p className="mt-2 text-sm text-slate-400 leading-relaxed">
          Secure3 System modernizes a three-module cybersecurity toolkit into a browser-native,
          privacy-first web application powered by standards-compliant cryptography.
        </p>
      </div>

      {/* Preserved & Modernized Three Modules */}
      <section className="glass-surface rounded-2xl border border-slate-800/90 p-6 sm:p-7 space-y-5">
        <h2 className="text-lg font-semibold text-slate-100">Three Modernized Security Modules</h2>

        <div className="divide-y divide-slate-800/80 text-sm">
          <div className="py-4 first:pt-0 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-slate-100">01. Text Encryption &amp; Decryption</h3>
              <button
                type="button"
                onClick={() => onNavigate('text-encryption')}
                className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-200 whitespace-nowrap"
              >
                <span>Open</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Upgrades traditional text ciphers to authenticated AES-256-GCM using the Web Crypto
              API, PBKDF2-SHA256 with at least 600,000 iterations, random 16-byte salts, random
              12-byte IVs, and a self-describing armored format that decrypts reliably across
              sessions.
            </p>
          </div>

          <div className="py-4 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-slate-100">02. Image Encryption &amp; Decryption</h3>
              <button
                type="button"
                onClick={() => onNavigate('image-encryption')}
                className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-200 whitespace-nowrap"
              >
                <span>Open</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Reads PNG, JPG, JPEG, and WEBP images directly as binary ArrayBuffers, encrypts them
              losslessly into a custom versioned <code className="text-cyan-300">.sec3img</code>{' '}
              container preserving filename and MIME metadata, and verifies reconstructed SHA-256
              digests on decryption.
            </p>
          </div>

          <div className="py-4 last:pb-0 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-slate-100">
                03. Safe Consent-Based Keyboard Tester
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('keyboard-tester')}
                className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-200 whitespace-nowrap"
              >
                <span>Open</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Reimagines the educational keylogger demonstration responsibly: strictly scoped to a
              dedicated typing test input field inside the page, activated only when the user clicks
              Start Test, with zero global hooks, zero background capture, and zero server uploads.
            </p>
          </div>
        </div>
      </section>

      {/* Technology Stack Table */}
      <section className="glass-surface rounded-2xl border border-slate-800/90 p-6 sm:p-7 space-y-4">
        <h2 className="text-lg font-semibold text-slate-100">Technology Stack &amp; Privacy</h2>
        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-left text-xs sm:text-sm">
            <tbody className="divide-y divide-slate-800/80 bg-[#060C17]">
              <tr>
                <th className="px-4 py-3 font-medium text-slate-400 w-44">Frontend</th>
                <td className="px-4 py-3 text-slate-200">
                  React 19, TypeScript, Tailwind CSS, Lucide Icons
                </td>
              </tr>
              <tr>
                <th className="px-4 py-3 font-medium text-slate-400">Cryptography</th>
                <td className="px-4 py-3 text-slate-200 font-mono text-xs">
                  Web Crypto API (SubtleCrypto) · AES-256-GCM · PBKDF2-SHA256 (600,000+ rounds)
                </td>
              </tr>
              <tr>
                <th className="px-4 py-3 font-medium text-slate-400">File Processing</th>
                <td className="px-4 py-3 text-slate-200">
                  Browser File API, ArrayBuffer, DataView, Blob downloads (100% client-side)
                </td>
              </tr>
              <tr>
                <th className="px-4 py-3 font-medium text-slate-400">Backend &amp; AI</th>
                <td className="px-4 py-3 text-slate-200">
                  Node.js + Express server hosting the optional server-side Google Gemini educational
                  assistant via environment variables
                </td>
              </tr>
              <tr>
                <th className="px-4 py-3 font-medium text-slate-400">Privacy Boundary</th>
                <td className="px-4 py-3 text-slate-200">
                  Zero passwords, keys, plaintexts, or images ever leave the browser or reach the
                  Gemini API.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
