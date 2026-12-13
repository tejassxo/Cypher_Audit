import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Eye, EyeOff, RotateCcw, X } from 'lucide-react';

interface MemoryDrillModalProps {
  target: string;
  title: string;
  onClose: () => void;
}

export function MemoryDrillModal({ target, title, onClose }: MemoryDrillModalProps) {
  const [round, setRound] = useState<1 | 2 | 3>(1);
  const [attempt, setAttempt] = useState('');
  const [feedback, setFeedback] = useState<'idle' | 'match' | 'miss'>('idle');
  const [done, setDone] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const isVisibleRound = round === 1;

  useEffect(() => {
    inputRef.current?.focus();
  }, [round, done]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (attempt === target) {
      setFeedback('match');
      if (round === 3) {
        setDone(true);
      } else {
        setTimeout(() => {
          setRound((r) => (r + 1) as 1 | 2 | 3);
          setAttempt('');
          setFeedback('idle');
        }, 420);
      }
    } else {
      setFeedback('miss');
    }
  };

  const handleRestart = () => {
    setRound(1);
    setAttempt('');
    setFeedback('idle');
    setDone(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="drill-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="glass-panel max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 id="drill-title" className="text-lg font-semibold text-white">
              Can I Remember This?
            </h2>
            <p className="mt-0.5 text-xs text-neutral-400">
              {title} · 3-round typing practice
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close practice drill"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/[0.05] text-neutral-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Round Indicators */}
        <div className="mb-4 grid grid-cols-3 gap-2">
          {[1, 2, 3].map((r) => {
            const completed = done || r < round;
            const active = !done && r === round;
            return (
              <div
                key={r}
                className={`rounded-lg border px-2.5 py-2 text-center text-xs font-medium ${
                  completed
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : active
                      ? 'border-white/30 bg-white/[0.08] text-white'
                      : 'border-white/[0.08] bg-inset/60 text-neutral-500'
                }`}
              >
                <div className="flex items-center justify-center gap-1">
                  {r === 1 ? (
                    <Eye className="h-3 w-3" />
                  ) : (
                    <EyeOff className="h-3 w-3" />
                  )}
                  <span>Round {r}</span>
                </div>
                <div className="mt-0.5 text-[10px] opacity-80">
                  {r === 1 ? 'Visible' : 'From Memory'}
                </div>
              </div>
            );
          })}
        </div>

        {done ? (
          <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-5 text-center">
            <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-400" />
            <p className="mt-2.5 text-base font-semibold text-white">
              Locked into memory!
            </p>
            <p className="mt-1 text-xs text-neutral-300">
              You typed it correctly 3 times in a row (twice without looking).
            </p>
            <div className="mt-4 flex justify-center gap-2">
              <button
                type="button"
                onClick={handleRestart}
                className="btn-liquid-glass rounded-xl px-4 py-2 text-xs font-medium"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Practice Again
              </button>
              <button
                type="button"
                onClick={onClose}
                className="btn-liquid-glass rounded-xl border-emerald-400/40 bg-emerald-500/20 px-4 py-2 text-xs font-medium text-emerald-200"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            {isVisibleRound ? (
              <div className="input-obsidian select-none break-all rounded-xl px-3.5 py-3 text-center font-mono text-sm font-medium text-white">
                {target}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-white/15 bg-inset/60 px-3.5 py-3 text-center text-xs text-neutral-400">
                Type it from memory without looking.
              </div>
            )}

            <input
              ref={inputRef}
              type={isVisibleRound ? 'text' : 'password'}
              value={attempt}
              onChange={(e) => {
                setAttempt(e.target.value);
                if (feedback !== 'idle') setFeedback('idle');
              }}
              placeholder={isVisibleRound ? 'Type the password above...' : 'Type from memory...'}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              className={`input-obsidian w-full rounded-xl px-4 py-3 font-mono text-sm text-white ${
                feedback === 'miss'
                  ? 'border-red-500/60 focus:border-red-400'
                  : feedback === 'match'
                    ? 'border-emerald-500/60 focus:border-emerald-400'
                    : ''
              }`}
            />

            {feedback === 'miss' && (
              <p className="text-xs font-medium text-red-400">
                Not an exact match yet—double-check uppercase letters, symbols, and numbers.
              </p>
            )}
            {feedback === 'match' && (
              <p className="text-xs font-medium text-emerald-400">
                Exact match! Moving to the next round...
              </p>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="btn-liquid-glass rounded-xl px-4 py-2 text-xs font-medium text-neutral-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-liquid-glass rounded-xl border-emerald-400/40 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-200"
              >
                Check Round {round}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
