import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { IntroSplash } from './components/IntroSplash';
import { TopHudBar } from './components/TopHudBar';
import { LandingPage } from './components/LandingPage';
import { PasswordWorkstation } from './components/PasswordWorkstation';
import { SiteFooter } from './components/SiteFooter';
import type {
  AuditResult,
  BreachResult,
  UserContextInput,
  WorkerInboundMessage,
  WorkerOutboundMessage,
} from './types/audit';

const EMPTY_CONTEXT: UserContextInput = {
  firstName: '',
  birthYear: '',
  cityOrAlias: '',
};

const EMPTY_AUDIT: AuditResult = {
  passwordLength: 0,
  score: 0,
  strengthLabel: 'Empty',
  rawEntropyBits: 0,
  effectiveEntropyBits: 0,
  penaltyBits: 0,
  normalizedLeet: '',
  charset: {
    length: 0,
    lowercase: 0,
    uppercase: 0,
    digits: 0,
    symbols: 0,
    unicode: 0,
    poolSize: 0,
    rawEntropyBits: 0,
  },
  kdfMatrix: [
    {
      id: 'fast-hash',
      algorithm: 'MD5 / SHA-1',
      hardwareProfile: '8x RTX 4090 Rig',
      guessesPerSecond: 1.5e11,
      estimatedSeconds: 0,
      formattedTime: '—',
      resistanceLabel: 'Instant',
    },
    {
      id: 'ntlm-sha256',
      algorithm: 'SHA-256 / NTLM',
      hardwareProfile: '8x RTX 4090 Rig',
      guessesPerSecond: 4.0e10,
      estimatedSeconds: 0,
      formattedTime: '—',
      resistanceLabel: 'Instant',
    },
    {
      id: 'bcrypt-10',
      algorithm: 'bcrypt (cost=10)',
      hardwareProfile: '8x RTX 4090 Rig',
      guessesPerSecond: 1.5e5,
      estimatedSeconds: 0,
      formattedTime: '—',
      resistanceLabel: 'Instant',
    },
    {
      id: 'argon2id',
      algorithm: 'Argon2id (64MiB, t=3)',
      hardwareProfile: 'Dedicated GPU Cluster',
      guessesPerSecond: 800,
      estimatedSeconds: 0,
      formattedTime: '—',
      resistanceLabel: 'Instant',
    },
  ],
  diagnostics: [],
  hardenerSuggestions: [],
  analyzedAtMs: 0,
  computeDurationMs: 0,
};

const IDLE_BREACH: BreachResult = {
  state: 'idle',
  prefix: null,
  suffixChecked: false,
  count: 0,
  message: 'Type a password above to check it against known public data leaks.',
};

export default function App() {
  const [introKey, setIntroKey] = useState(0);
  const [showIntro, setShowIntro] = useState(true);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('cypher-theme');
      if (saved === 'light' || saved === 'dark') return saved;
    }
    return 'dark';
  });
  const [activeView, setActiveView] = useState<'landing' | 'checker'>('landing');
  const [password, setPassword] = useState('');
  const [context, setContext] = useState<UserContextInput>(EMPTY_CONTEXT);
  const [offlineMode, setOfflineMode] = useState(false);
  const [workerReady, setWorkerReady] = useState(false);
  const [audit, setAudit] = useState<AuditResult>(EMPTY_AUDIT);
  const [breach, setBreach] = useState<BreachResult>(IDLE_BREACH);
  const [autoClearEnabled, setAutoClearEnabled] = useState(true);
  const [autoClearSeconds, setAutoClearSeconds] = useState<number | null>(null);

  const workerRef = useRef<Worker | null>(null);
  const auditSeqRef = useRef(0);
  const breachSeqRef = useRef(0);
  const viewRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const worker = new Worker(new URL('./workers/audit.worker.ts', import.meta.url), {
      type: 'module',
    });
    workerRef.current = worker;
    setWorkerReady(true);

    worker.onmessage = (event: MessageEvent<WorkerOutboundMessage>) => {
      const msg = event.data;
      if (msg.type === 'AUDIT_RESULT' && msg.requestId === auditSeqRef.current) {
        setAudit(msg.result);
      } else if (msg.type === 'BREACH_RESULT' && msg.requestId === breachSeqRef.current) {
        setBreach(msg.result);
      }
    };

    return () => {
      worker.terminate();
      workerRef.current = null;
      setWorkerReady(false);
    };
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.classList.remove('dark', 'light');
    root.classList.add(theme);
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute('content', theme);
    try {
      window.localStorage.setItem('cypher-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      if ('scrollRestoration' in window.history) {
        window.history.scrollRestoration = 'manual';
      }
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  useEffect(() => {
    if (!showIntro && typeof window !== 'undefined') {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [showIntro]);

  useEffect(() => {
    if (!viewRef.current) return;
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    gsap.fromTo(
      viewRef.current,
      { opacity: 0, y: 12 },
      { opacity: 1, y: 0, duration: 0.35, ease: 'power3.out' }
    );
  }, [activeView]);

  useEffect(() => {
    const worker = workerRef.current;
    if (!worker) return;
    const requestId = ++auditSeqRef.current;
    const payload: WorkerInboundMessage = {
      type: 'AUDIT',
      requestId,
      password,
      context,
    };
    worker.postMessage(payload);
  }, [password, context]);

  useEffect(() => {
    const worker = workerRef.current;
    if (!worker) return;

    if (!password) {
      breachSeqRef.current++;
      setBreach(IDLE_BREACH);
      return;
    }

    const requestId = ++breachSeqRef.current;
    setBreach((prev) => ({
      ...prev,
      state: offlineMode ? 'offline' : 'checking',
      message: offlineMode
        ? 'Offline Mode is on — generating a local 5-character code only...'
        : 'Checking privately using only the first 5 scrambled characters...',
    }));

    const timer = window.setTimeout(() => {
      const payload: WorkerInboundMessage = {
        type: 'BREACH_CHECK',
        requestId,
        password,
        offlineMode,
      };
      worker.postMessage(payload);
    }, 320);

    return () => window.clearTimeout(timer);
  }, [password, offlineMode]);

  // 60-second inactivity auto-clear for memory safety on shared screens
  useEffect(() => {
    if (!autoClearEnabled || !password) {
      setAutoClearSeconds(null);
      return;
    }

    let remaining = 60;
    setAutoClearSeconds(remaining);

    const interval = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        setPassword('');
        setAutoClearSeconds(null);
        window.clearInterval(interval);
      } else {
        setAutoClearSeconds(remaining);
      }
    }, 1000);

    return () => window.clearInterval(interval);
  }, [password, autoClearEnabled]);

  const handleNavigate = useCallback((view: 'landing' | 'checker') => {
    setActiveView(view);
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleTestUpgrade = useCallback((candidate: string) => {
    setPassword(candidate);
  }, []);

  const handleReplayIntro = useCallback(() => {
    setIntroKey((k) => k + 1);
    setShowIntro(true);
  }, []);

  const handleToggleTheme = useCallback(
    (origin?: { x: number; y: number }) => {
      const nextTheme: 'dark' | 'light' = theme === 'dark' ? 'light' : 'dark';
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const doc = document as Document & {
        startViewTransition?: (cb: () => void) => {
          ready: Promise<void>;
        };
      };

      if (!doc.startViewTransition || prefersReduced) {
        setTheme(nextTheme);
        return;
      }

      const x = origin?.x ?? window.innerWidth / 2;
      const y = origin?.y ?? window.innerHeight / 2;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      const transition = doc.startViewTransition(() => {
        const root = document.documentElement;
        root.classList.remove('dark', 'light');
        root.classList.add(nextTheme);
        setTheme(nextTheme);
      });

      void transition.ready.then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 520,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          }
        );
      });
    },
    [theme]
  );

  // Global keyboard shortcut: T triggers the radial drop theme transition
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);
      if (isTyping || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        handleToggleTheme();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleToggleTheme]);

  return (
    <div className="glass-grid-backdrop flex min-h-[100dvh] flex-col bg-void text-neutral-100">
      {showIntro && (
        <IntroSplash key={introKey} onComplete={() => setShowIntro(false)} />
      )}

      <TopHudBar
        activeView={activeView}
        onNavigate={handleNavigate}
        offlineMode={offlineMode}
        onToggleOffline={() => setOfflineMode((prev) => !prev)}
        workerReady={workerReady}
        onReplayIntro={handleReplayIntro}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      <main className="flex flex-1 flex-col">
        <div ref={viewRef} className="flex flex-1 flex-col">
          {activeView === 'landing' ? (
            <LandingPage onGetStarted={() => handleNavigate('checker')} />
          ) : (
            <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-4 sm:px-6 lg:px-8">
              <PasswordWorkstation
                password={password}
                onPasswordChange={setPassword}
                context={context}
                onContextChange={setContext}
                audit={audit}
                breach={breach}
                offlineMode={offlineMode}
                onTestUpgrade={handleTestUpgrade}
                autoClearSeconds={autoClearSeconds}
                autoClearEnabled={autoClearEnabled}
                onToggleAutoClear={() => setAutoClearEnabled((prev) => !prev)}
              />
            </div>
          )}
        </div>
      </main>

      <SiteFooter
        onNavigate={handleNavigate}
        onReplayIntro={handleReplayIntro}
        offlineMode={offlineMode}
        onToggleOffline={() => setOfflineMode((prev) => !prev)}
      />
    </div>
  );
}
