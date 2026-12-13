import { useState } from 'react';
import { ArrowUpRight, Brain, Check, Copy, Sparkles } from 'lucide-react';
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
      <div className="flex h-full min-h-[168px] flex-col items-center justify-center rounded-xl border border-dashed border-emerald-500/30 bg-emerald-500/[0.05] px-4 text-center">
        <p className="font-sans text-xs font-semibold uppercase tracking-wide text-emerald-400">
          Password Is Already Strong
        </p>
        <p className="mt-1.5 text-xs text-neutral-400">
          No emergency upgrades needed—just make sure you don&apos;t reuse it across websites.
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
    <div className="flex flex-col gap-2 lg:max-h-[240px] lg:overflow-y-auto lg:pr-1">
      {suggestions.map((item) => {
        const isCopied = copiedId === item.id;
        return (
          <article
            key={item.id}
            className="rounded-xl border border-white/[0.12] bg-inset/80 px-3 py-2.5"
          >
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] text-neutral-500">
                  TIER {item.tier}
                </span>
                <h3 className="text-xs font-semibold text-white">{item.title}</h3>
              </div>
              <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] tabular-nums text-emerald-300">
                ~{item.estimatedBits} score
              </span>
            </div>

            <div className="break-all rounded-lg border border-hairline bg-void/70 px-2.5 py-1.5 font-mono text-[11px] text-neutral-100">
              {item.candidate}
            </div>

            <div className="mt-2 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleCopy(item.id, item.candidate)}
                className="btn-liquid-glass flex-1 rounded-lg px-2 py-1.5 font-sans text-[11px] font-medium"
              >
                {isCopied ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-400" />
                    <span className="text-emerald-300">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => onPractice(item.testableValue, item.title)}
                className="btn-liquid-glass flex-1 rounded-lg px-2 py-1.5 font-sans text-[11px] font-medium text-neutral-200"
                title="Practice typing this password from memory"
              >
                <Brain className="h-3 w-3" />
                <span>Practice</span>
              </button>
              <button
                type="button"
                onClick={() => onTestUpgrade(item.testableValue)}
                className="btn-liquid-glass flex-1 rounded-lg border-emerald-400/30 bg-emerald-500/10 px-2 py-1.5 font-sans text-[11px] font-medium text-emerald-300 hover:border-emerald-400/60 hover:bg-emerald-500/20"
              >
                <Sparkles className="h-3 w-3" />
                <span>Test</span>
                <ArrowUpRight className="h-3 w-3 opacity-80" />
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
