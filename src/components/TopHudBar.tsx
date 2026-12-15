import {
  BookOpen,
  KeyRound,
  Lock,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sun,
  Wifi,
  WifiOff,
} from 'lucide-react';

interface TopHudBarProps {
  activeView: 'landing' | 'checker';
  onNavigate: (view: 'landing' | 'checker') => void;
  offlineMode: boolean;
  onToggleOffline: () => void;
  workerReady: boolean;
  onReplayIntro: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: (origin?: { x: number; y: number }) => void;
}

function CypherEmblem() {
  return (
    <div className="logo-frame relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/20 shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.32),inset_0_-1px_1px_rgba(0,0,0,0.5),0_6px_18px_rgba(0,0,0,0.35)]">
      <img
        src="/cypher-emblem.png"
        alt="Cypher Check Logo"
        className="h-full w-full object-cover"
        draggable={false}
      />
      <div
        className="pointer-events-none absolute inset-0 rounded-xl shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.28)]"
        aria-hidden="true"
      />
    </div>
  );
}

export function TopHudBar({
  activeView,
  onNavigate,
  offlineMode,
  onToggleOffline,
  workerReady,
  onReplayIntro,
  theme,
  onToggleTheme,
}: TopHudBarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-void/80 backdrop-blur-2xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="flex min-w-0 items-center gap-2.5 text-left transition-opacity hover:opacity-90 sm:gap-3"
            title="Go to Home & Tips"
          >
            <CypherEmblem />
            <div className="flex min-w-0 flex-col">
              <div className="flex items-center gap-2">
                <span className="truncate font-sans text-base font-semibold tracking-tight text-white sm:text-lg">
                  Cypher Check
                </span>
                <span className="hidden h-3 w-px bg-white/20 md:inline-block" />
                <span className="hidden font-sans text-xs font-medium text-neutral-400 md:inline-block">
                  {workerReady ? 'Ready' : 'Starting'}
                </span>
              </div>
              <span className="hidden truncate font-sans text-xs text-neutral-500 sm:block">
                Private Password Checker
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={onReplayIntro}
            aria-label="Replay intro animation"
            title="Replay 2-second intro"
            className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-neutral-400 transition-colors hover:border-white/25 hover:bg-white/[0.09] hover:text-white sm:flex"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => onNavigate(activeView === 'landing' ? 'checker' : 'landing')}
            className="btn-liquid-glass rounded-full px-2.5 py-1.5 font-sans text-xs font-medium text-neutral-200 sm:px-3.5"
          >
            {activeView === 'landing' ? (
              <>
                <KeyRound className="h-3.5 w-3.5" />
                <span>Checker</span>
              </>
            ) : (
              <>
                <BookOpen className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">About &amp; Tips</span>
                <span className="sm:hidden">Tips</span>
              </>
            )}
          </button>

          <div
            className="status-pill hidden md:inline-flex"
            title="Your password never leaves this browser tab"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            <span>100% PRIVATE</span>
          </div>

          <div
            className="status-pill hidden lg:inline-flex"
            title="Runs completely inside your device memory"
          >
            <Lock className="h-3 w-3 text-neutral-300" />
            <span>LOCAL ONLY</span>
          </div>

          <button
            type="button"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              onToggleTheme({
                x: rect.left + rect.width / 2,
                y: rect.top + rect.height / 2,
              });
            }}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="btn-liquid-glass flex h-8 w-8 shrink-0 items-center justify-center rounded-full p-0 text-neutral-200 transition-transform duration-200 active:scale-90"
          >
            <span
              className={`flex items-center justify-center transition-transform duration-300 ${
                theme === 'dark' ? 'rotate-0' : '-rotate-12'
              }`}
            >
              {theme === 'dark' ? (
                <Sun className="h-3.5 w-3.5" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleOffline}
            aria-pressed={offlineMode}
            className={`btn-liquid-glass rounded-full px-2.5 py-1.5 font-sans text-xs font-medium sm:px-3.5 ${
              offlineMode
                ? 'border-amber-400/40 bg-amber-500/15 text-amber-300'
                : 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300'
            }`}
            title="Turn internet leak checking off or on"
          >
            {offlineMode ? (
              <>
                <WifiOff className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Offline</span>
              </>
            ) : (
              <>
                <Wifi className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Leak Check On</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
