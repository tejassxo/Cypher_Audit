import { useState } from 'react';
import { Brain, Check, Copy, Sparkles } from 'lucide-react';
import type { HardenerSuggestion } from '../types/audit';

interface SmartHardenerProps {
  suggestions: HardenerSuggestion[];
  onTestUpgrade: (candidate: string) => void;
  onPractice: (candidate: string, title: string) => void;
}

export function SmartHardener({
  suggestions,
  onTestUpgrade,
  onPractice,
}: SmartHardenerProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (suggestions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/[0.06] px-4 py-6 text-center">
        <p className="text-sm font-semibold text-emerald-400">
          Your password is already strong!
        </p>
        <p className="mt-1 text-xs text-neutral-400">
          Just make sure you only use it on one website.
        </p>
      </div>
    );
  }

  const handleCopy = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    } catch {
      // Clipboard API unavailable in non-secure context
    }
  };

  return (
    <div className="flex flex-col gap-2.5">
      {suggestions.map((item) => {
        const isCopied = copiedId === item.id;
        return (
          <div
            key={item.id}
            className="flex flex-col gap-2 rounded-xl border border-white/[0.1] bg-inset/80 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0 flex-1">
              <div className="text-xs font-medium text-neutral-400">{item.title}</div>
              <div className="mt-0.5 truncate font-mono text-sm font-medium text-white">
                {item.candidate}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleCopy(item.id, item.candidate)}
                className="btn-liquid-glass rounded-lg px-2.5 py-1.5 text-xs font-medium"
              >
                {isCopied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="text-emerald-300">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => onTestUpgrade(item.testableValue)}
                className="btn-liquid-glass rounded-lg border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/25"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Use</span>
              </button>
              <button
                type="button"
                onClick={() => onPractice(item.testableValue, item.title)}
                className="btn-liquid-glass rounded-lg px-2 py-1.5 text-xs text-neutral-300"
                title="Practice typing this from memory"
                aria-label={`Practice typing ${item.title}`}
              >
                <Brain className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
