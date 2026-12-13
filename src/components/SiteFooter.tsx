import { useState } from 'react';
import { FileText, Globe, Lock, ShieldCheck, X } from 'lucide-react';

function GithubIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
    </svg>
  );
}

function LinkedinIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
    </svg>
  );
}

type DocId = 'privacy' | 'security' | 'terms' | 'license';

interface DocContent {
  title: string;
  subtitle: string;
  paragraphs: string[];
  codeBlock?: string;
}

const DOCS: Record<DocId, DocContent> = {
  privacy: {
    title: 'Privacy Policy',
    subtitle: 'Zero storage, zero accounts, zero tracking.',
    paragraphs: [
      'Cypher Check runs entirely inside your own browser. Any password, name, birth year, or city you type is kept strictly in temporary device memory while this tab is open.',
      'We do not have a backend server, database, analytics tracker, or advertising script. We never store, log, sell, or see your passwords.',
      'Your dark/light theme choice is the only setting saved in browser localStorage. Enabling Auto-Clear automatically wipes the password field after 60 seconds of inactivity.',
    ],
  },
  security: {
    title: 'Security & How Leak Check Works',
    subtitle: 'Real breach matching using k-anonymity privacy.',
    paragraphs: [
      'When Leak Check is turned on, your browser computes a SHA-1 scrambled code of your password locally using the built-in Web Crypto API.',
      'Only the first 5 characters of that scrambled code are sent to Have I Been Pwned (api.pwnedpasswords.com/range/{prefix}) with Add-Padding enabled, no referrer header, and no cookies.',
      'The full match happens strictly inside your browser memory. If you turn on Offline Mode, zero network requests are made at all.',
      'A strict Content Security Policy (CSP) restricts this page so it can only communicate with itself and the official Have I Been Pwned range API.',
    ],
  },
  terms: {
    title: 'Terms of Use',
    subtitle: 'Educational and defensive security tool.',
    paragraphs: [
      'Cypher Check is provided as a free, client-side educational and self-audit tool to help users understand password safety and improve their personal account security.',
      'Crack-time estimates are mathematical approximations based on typical GPU throughput models. Always pair strong, unique passwords with 2-Step Verification (2FA) or Passkeys where available.',
      'This software is provided "as is" without warranty of any kind, as described in the MIT License.',
    ],
  },
  license: {
    title: 'MIT License',
    subtitle: 'Open-source license governing Cypher Check.',
    paragraphs: [],
    codeBlock: `MIT License

Copyright (c) 2026 Cypher Check

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`,
  },
};

interface SiteFooterProps {
  onNavigate: (view: 'landing' | 'checker') => void;
  onReplayIntro: () => void;
  offlineMode: boolean;
  onToggleOffline: () => void;
}

export function SiteFooter({
  onNavigate,
  onReplayIntro,
  offlineMode,
  onToggleOffline,
}: SiteFooterProps) {
  const [openDoc, setOpenDoc] = useState<DocId | null>(null);
  const currentDoc = openDoc ? DOCS[openDoc] : null;

  return (
    <>
      <footer className="border-t border-white/[0.08] bg-ground/80">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
            {/* Brand Column */}
            <div className="space-y-2.5 lg:col-span-2">
              <div className="flex items-center gap-2.5">
                <div className="logo-frame flex h-7 w-7 items-center justify-center overflow-hidden rounded-lg border border-white/20">
                  <img
                    src="/cypher-emblem.png"
                    alt="Cypher Check Logo"
                    className="h-full w-full object-cover"
                    draggable={false}
                  />
                </div>
                <span className="font-sans text-base font-semibold tracking-tight text-white">
                  Cypher Check
                </span>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-neutral-400">
                A private, browser-only password safety checker. Test strength, catch common
                patterns, check real public data leaks safely, and generate stronger upgrades—without
                ever sending your password to a server.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-neutral-400">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                  100% Private
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-neutral-400" />
                  No Database / No Cookies
                </span>
              </div>
            </div>

            {/* App Links */}
            <div>
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-neutral-300">
                Application
              </h3>
              <ul className="space-y-2 text-sm text-neutral-400">
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('landing')}
                    className="transition-colors hover:text-white"
                  >
                    About &amp; Safety Tips
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('checker')}
                    className="transition-colors hover:text-white"
                  >
                    Password Checker
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onReplayIntro}
                    className="transition-colors hover:text-white"
                  >
                    Replay Intro Animation
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onToggleOffline}
                    className="transition-colors hover:text-white"
                  >
                    {offlineMode ? 'Turn Leak Check On' : 'Switch to Offline Mode'}
                  </button>
                </li>
              </ul>
            </div>

            {/* Legal & Docs */}
            <div>
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-neutral-300">
                Documents &amp; Info
              </h3>
              <ul className="space-y-2 text-sm text-neutral-400">
                <li>
                  <button
                    type="button"
                    onClick={() => setOpenDoc('privacy')}
                    className="transition-colors hover:text-white"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setOpenDoc('security')}
                    className="transition-colors hover:text-white"
                  >
                    Security &amp; Leak Check
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setOpenDoc('terms')}
                    className="transition-colors hover:text-white"
                  >
                    Terms of Use
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setOpenDoc('license')}
                    className="inline-flex items-center gap-1.5 transition-colors hover:text-white"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    MIT License
                  </button>
                </li>
              </ul>
            </div>

            {/* Creator / Connect Links */}
            <div>
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-neutral-300">
                Connect
              </h3>
              <ul className="space-y-2 text-sm text-neutral-400">
                <li>
                  <a
                    href="https://github.com/tejassxo"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 transition-colors hover:text-white"
                  >
                    <GithubIcon className="h-4 w-4 shrink-0" />
                    <span>GitHub</span>
                  </a>
                </li>
                <li>
                  <a
                    href="https://mtejasyadav.vercel.app"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 transition-colors hover:text-white"
                  >
                    <Globe className="h-4 w-4 shrink-0" />
                    <span>Portfolio</span>
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.linkedin.com/in/tejassxo/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 transition-colors hover:text-white"
                  >
                    <LinkedinIcon className="h-4 w-4 shrink-0" />
                    <span>LinkedIn</span>
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-5 text-xs text-neutral-500">
            <span>© 2026 Cypher Check. Released under the MIT License.</span>
            <span>Leak range checks powered by Have I Been Pwned (k-anonymity, 5-char prefix only).</span>
          </div>
        </div>
      </footer>

      {/* Document Reader Modal */}
      {currentDoc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="doc-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setOpenDoc(null)}
        >
          <div
            className="glass-panel max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-2xl p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h2 id="doc-modal-title" className="text-xl font-semibold text-white">
                  {currentDoc.title}
                </h2>
                <p className="mt-1 text-sm text-neutral-400">{currentDoc.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpenDoc(null)}
                aria-label="Close document"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/[0.05] text-neutral-300 transition-colors hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {currentDoc.paragraphs.length > 0 && (
              <div className="space-y-3 text-sm leading-relaxed text-neutral-300">
                {currentDoc.paragraphs.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            )}

            {currentDoc.codeBlock && (
              <pre className="input-obsidian overflow-x-auto whitespace-pre-wrap rounded-xl p-4 font-mono text-xs leading-relaxed text-neutral-200">
                {currentDoc.codeBlock}
              </pre>
            )}

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setOpenDoc(null)}
                className="btn-liquid-glass rounded-xl px-4 py-2 text-sm font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
