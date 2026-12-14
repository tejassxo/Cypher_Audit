import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Cpu,
  Dices,
  Eye,
  EyeOff,
  Fingerprint,
  Info,
  KeyRound,
  Radar,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Terminal,
  UserRound,
  WifiOff,
  X,
} from 'lucide-react';
import type {
  AuditDiagnostic,
  AuditResult,
  BreachResult,
  KdfCrackRow,
  UserContextInput,
} from '../types/audit';
import { SmartHardener } from './SmartHardener';
import { generatePassphrase, generateRandomPassword } from '../utils/passwordGenerator';
import { MemoryDrillModal } from './MemoryDrillModal';

interface PasswordWorkstationProps {
  password: string;
  onPasswordChange: (value: string) => void;
  context: UserContextInput;
  onContextChange: (next: UserContextInput) => void;
  audit: AuditResult;
  breach: BreachResult;
  offlineMode: boolean;
  onTestUpgrade: (candidate: string) => void;
  autoClearSeconds: number | null;
  autoClearEnabled: boolean;
  onToggleAutoClear: () => void;
}

const KDF_FRIENDLY_LABELS: Record<string, string> = {
  'fast-hash': 'Old Websites',
  'ntlm-sha256': 'Normal Websites',
  'bcrypt-10': 'Protected Websites',
  argon2id: 'Top-Security Websites',
};

type Tone = 'neutral' | 'red' | 'yellow' | 'green';

function getStrengthTone(length: number, score: number): Tone {
  if (length === 0) return 'neutral';
  if (score <= 1) return 'red';
  if (score === 2) return 'yellow';
  return 'green';
}

const TONE_META: Record<
  Tone,
  {
    text: string;
    bar: string;
    panelBorder: string;
    inputFocus: string;
    badge: string;
    hint: string;
  }
> = {
  neutral: {
    text: 'text-white',
    bar: 'bg-white/20',
    panelBorder: 'border-white/[0.16]',
    inputFocus: 'focus:border-white/40',
    badge: 'border-white/15 bg-white/[0.06] text-neutral-300',
    hint: 'Type a password to see how safe it is.',
  },
  red: {
    text: 'text-red-400',
    bar: 'bg-red-500',
    panelBorder: 'border-red-500/35',
    inputFocus: 'border-red-500/55 focus:border-red-400',
    badge: 'border-red-500/40 bg-red-500/15 text-red-300',
    hint: 'Easy to guess — upgrade this right away.',
  },
  yellow: {
    text: 'text-amber-400',
    bar: 'bg-amber-400',
    panelBorder: 'border-amber-400/35',
    inputFocus: 'border-amber-400/55 focus:border-amber-300',
    badge: 'border-amber-400/40 bg-amber-500/15 text-amber-300',
    hint: 'Average — a few more characters will make it solid.',
  },
  green: {
    text: 'text-emerald-400',
    bar: 'bg-emerald-400',
    panelBorder: 'border-emerald-500/35',
    inputFocus: 'border-emerald-400/55 focus:border-emerald-300',
    badge: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
    hint: 'Strong — hard for hackers and computers to crack.',
  },
};

function kdfBadgeClasses(label: KdfCrackRow['resistanceLabel']): string {
  if (label === 'Instant' || label === 'Minutes') {
    return 'border-red-500/35 bg-red-500/12 text-red-300';
  }
  if (label === 'Hours/Days') {
    return 'border-amber-400/35 bg-amber-500/12 text-amber-300';
  }
  return 'border-emerald-500/35 bg-emerald-500/12 text-emerald-300';
}

function DiagnosticIcon({ severity }: { severity: AuditDiagnostic['severity'] }) {
  if (severity === 'critical')
    return <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-red-400" />;
  if (severity === 'warning')
    return <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />;
  if (severity === 'pass')
    return <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />;
  return <Info className="h-3.5 w-3.5 shrink-0 text-neutral-400" />;
}

interface HighlightSpan {
  text: string;
  severity: 'none' | 'warning' | 'critical';
  reason?: string;
}

function buildHighlightSpans(password: string, diagnostics: AuditDiagnostic[]): HighlightSpan[] {
  if (!password) return [];
  const marks: Array<{ start: number; end: number; severity: 'warning' | 'critical'; reason: string }> = [];
  const lower = password.toLowerCase();

  for (const diag of diagnostics) {
    if (!diag.matchedFragment || (diag.severity !== 'critical' && diag.severity !== 'warning')) continue;
    const frag = diag.matchedFragment.toLowerCase();
    if (frag.length < 2) continue;
    const idx = lower.indexOf(frag);
    if (idx !== -1) {
      marks.push({
        start: idx,
        end: idx + frag.length,
        severity: diag.severity,
        reason: diag.label,
      });
    } else if (diag.category === 'leetspeak' && diag.code === 'LEET_REV') {
      marks.push({
        start: 0,
        end: password.length,
        severity: 'warning',
        reason: 'Letter swaps undone',
      });
    }
  }

  if (marks.length === 0) return [{ text: password, severity: 'none' }];

  const charSeverity: Array<{ sev: 'none' | 'warning' | 'critical'; reason?: string }> =
    Array.from({ length: password.length }, () => ({ sev: 'none' }));

  for (const m of marks) {
    for (let i = Math.max(0, m.start); i < Math.min(password.length, m.end); i++) {
      if (m.severity === 'critical' || charSeverity[i].sev === 'none') {
        charSeverity[i] = { sev: m.severity, reason: m.reason };
      }
    }
  }

  const spans: HighlightSpan[] = [];
  for (let i = 0; i < password.length; i++) {
    const cur = charSeverity[i];
    const last = spans[spans.length - 1];
    if (last && last.severity === cur.sev && last.reason === cur.reason) {
      last.text += password[i];
    } else {
      spans.push({ text: password[i], severity: cur.sev, reason: cur.reason });
    }
  }
  return spans;
}

export function PasswordWorkstation({
  password,
  onPasswordChange,
  context,
  onContextChange,
  audit,
  breach,
  offlineMode,
  onTestUpgrade,
  autoClearSeconds,
  autoClearEnabled,
  onToggleAutoClear,
}: PasswordWorkstationProps) {
  const [revealed, setRevealed] = useState(false);
  const [contextOpen, setContextOpen] = useState(false);
  const [generatorOpen, setGeneratorOpen] = useState(false);
  const [genMode, setGenMode] = useState<'passphrase' | 'random'>('passphrase');
  const [genLength, setGenLength] = useState(18);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [drillTarget, setDrillTarget] = useState<{ candidate: string; title: string } | null>(null);
  const [rightTab, setRightTab] = useState<'findings' | 'upgrades'>('findings');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const segmentRefs = useRef<Array<HTMLDivElement | null>>([]);
  const entropyNumberRef = useRef<HTMLSpanElement | null>(null);
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const prevEntropyRef = useRef<number>(0);

  const highlightSpans = useMemo(
    () => buildHighlightSpans(password, audit.diagnostics),
    [password, audit.diagnostics]
  );
  const hasHighlightedWeakness = highlightSpans.some((s) => s.severity !== 'none');

  // Keyboard shortcuts: / focuses input, Esc clears password, Ctrl+Enter toggles reveal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (e.key === '/' && !isTyping) {
        e.preventDefault();
        inputRef.current?.focus();
      } else if (e.key === 'Escape' && document.activeElement === inputRef.current) {
        onPasswordChange('');
        setGeneratorOpen(false);
      } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        setRevealed((r) => !r);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onPasswordChange]);

  const handleGenerate = (mode: 'passphrase' | 'random' = genMode, length = genLength) => {
    const value =
      mode === 'passphrase' ? generatePassphrase() : generateRandomPassword(length);
    onPasswordChange(value);
    setRevealed(true);
  };

  const activeSegments = password.length === 0 ? 0 : audit.score + 1;
  const tone = getStrengthTone(password.length, audit.score);
  const meta = TONE_META[tone];
  const hasUpgrades = audit.hardenerSuggestions.length > 0;

  useEffect(() => {
    segmentRefs.current.forEach((el, idx) => {
      if (!el) return;
      const shouldFill = idx < activeSegments;
      gsap.to(el, {
        scaleX: shouldFill ? 1 : 0,
        opacity: shouldFill ? 1 : 0.15,
        duration: 0.38,
        delay: shouldFill ? idx * 0.035 : 0,
        ease: 'power3.out',
        transformOrigin: 'left center',
      });
    });
  }, [activeSegments, audit.effectiveEntropyBits]);

  useEffect(() => {
    const target = entropyNumberRef.current;
    if (!target) return;
    const proxy = { val: prevEntropyRef.current };
    gsap.to(proxy, {
      val: audit.effectiveEntropyBits,
      duration: 0.4,
      ease: 'power2.out',
      onUpdate: () => {
        if (entropyNumberRef.current) {
          entropyNumberRef.current.textContent = proxy.val.toFixed(1);
        }
      },
    });
    prevEntropyRef.current = audit.effectiveEntropyBits;
  }, [audit.effectiveEntropyBits]);

  useEffect(() => {
    const drawer = drawerRef.current;
    if (!drawer) return;
    if (contextOpen) {
      gsap.fromTo(
        drawer,
        { opacity: 0, y: -6 },
        { opacity: 1, y: 0, duration: 0.24, ease: 'power2.out' }
      );
    }
  }, [contextOpen]);

  // If password becomes strong while on upgrades tab, smoothly show findings
  useEffect(() => {
    if (!hasUpgrades && rightTab === 'upgrades') {
      setRightTab('findings');
    }
  }, [hasUpgrades, rightTab]);

  const hasContext =
    context.firstName.trim().length > 0 ||
    context.birthYear.trim().length > 0 ||
    context.cityOrAlias.trim().length > 0;

  const breachIsBad = breach.state === 'compromised';
  const breachIsGood = breach.state === 'clean';
  const breachIsChecking = breach.state === 'checking';

  const breachContainerClasses = breachIsBad
    ? 'border-red-500/40 bg-red-500/[0.08]'
    : breachIsGood
      ? 'border-emerald-500/35 bg-emerald-500/[0.07]'
      : breachIsChecking
        ? 'border-amber-400/30 bg-amber-500/[0.05]'
        : 'border-white/[0.1] bg-inset/80';

  const breachPillClasses = breachIsBad
    ? 'border-red-500/45 bg-red-500/20 text-red-200'
    : breachIsGood
      ? 'border-emerald-500/40 bg-emerald-500/20 text-emerald-200'
      : breachIsChecking
        ? 'border-amber-400/40 bg-amber-500/15 text-amber-200'
        : 'border-white/15 bg-white/[0.06] text-neutral-300';

  return (
    <div
      aria-label="Private Password Checker"
      className="flex flex-col gap-4"
    >
      {/* Separate Box 1: Password Input Card */}
      <section
        aria-label="Password Input"
        className={`glass-panel rounded-2xl p-4 transition-colors duration-300 sm:p-6 ${meta.panelBorder}`}
      >
        {/* Header Row */}
        <div className="mb-3.5 flex flex-col gap-2.5 sm:mb-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-neutral-400">
            <KeyRound
              className={`h-4 w-4 shrink-0 ${tone === 'neutral' ? 'text-neutral-300' : meta.text}`}
            />
            <h1 className="font-sans text-base font-semibold tracking-tight text-white sm:text-xl">
              Check How Safe Your Password Is
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setGeneratorOpen((v) => !v);
                setContextOpen(false);
              }}
              aria-expanded={generatorOpen}
              className={`btn-liquid-glass rounded-xl px-3 py-1.5 font-sans text-xs font-medium ${
                generatorOpen ? 'border-emerald-400/50 text-emerald-300' : 'text-neutral-200'
              }`}
              title="Generate a strong password or passphrase locally"
            >
              <Dices className="h-3.5 w-3.5" />
              <span>Generate</span>
            </button>

            <button
              type="button"
              onClick={onToggleAutoClear}
              aria-pressed={autoClearEnabled}
              title="Automatically wipe the password from screen after 60 seconds of inactivity"
              className={`btn-liquid-glass rounded-xl px-3 py-1.5 font-sans text-xs font-medium ${
                autoClearEnabled ? 'text-neutral-200' : 'text-neutral-500'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>
                {autoClearEnabled
                  ? autoClearSeconds !== null
                    ? `Clear ${autoClearSeconds}s`
                    : 'Auto-Clear 60s'
                  : 'Auto-Clear Off'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setContextOpen((v) => !v);
                setGeneratorOpen(false);
              }}
              aria-expanded={contextOpen}
              className={`btn-liquid-glass rounded-xl px-3 py-1.5 font-sans text-xs font-medium ${
                hasContext ? 'border-amber-400/40 text-amber-300' : 'text-neutral-300'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Personal Info</span>
              {hasContext && (
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
              )}
              {contextOpen ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Extra-Tall Prominent Password Input */}
        <div className="relative">
          <div
            className={`pointer-events-none absolute inset-y-0 left-3.5 flex items-center transition-colors sm:left-5 ${
              tone === 'neutral' ? 'text-neutral-400' : meta.text
            }`}
          >
            <Fingerprint className="h-5 w-5 sm:h-7 sm:w-7" />
          </div>
          <input
            ref={inputRef}
            id="cypher-password-input"
            type={revealed ? 'text' : 'password'}
            value={password}
            onChange={(e) => onPasswordChange(e.target.value)}
            placeholder="Type any password to test..."
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            className={`input-obsidian min-h-[60px] w-full rounded-2xl py-4 pl-11 pr-24 font-mono text-base text-white transition-colors placeholder:font-sans placeholder:text-sm placeholder:text-neutral-500 sm:min-h-[82px] sm:py-6 sm:pl-14 sm:pr-28 sm:text-2xl sm:placeholder:text-lg lg:min-h-[90px] lg:py-7 lg:pl-16 lg:pr-32 lg:text-3xl ${meta.inputFocus}`}
          />
          <div className="absolute inset-y-0 right-2 flex items-center gap-1 sm:right-3 sm:gap-1.5">
            {password.length > 0 && (
              <button
                type="button"
                onClick={() => onPasswordChange('')}
                aria-label="Clear password input"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-neutral-400 transition-colors hover:bg-white/[0.08] hover:text-white sm:h-11 sm:w-11 lg:h-12 lg:w-12"
              >
                <X className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setRevealed((r) => !r)}
              aria-label={revealed ? 'Hide password' : 'Show password'}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.06] text-neutral-200 transition-colors hover:bg-white/[0.14] hover:text-white sm:h-11 sm:w-11 lg:h-12 lg:w-12"
            >
              {revealed ? (
                <EyeOff className="h-4 w-4 sm:h-5 sm:w-5" />
              ) : (
                <Eye className="h-4 w-4 sm:h-5 sm:w-5" />
              )}
            </button>
          </div>
        </div>

        {/* Inline Weakness Highlighter (shown when password is revealed) */}
        {revealed && password.length > 0 && hasHighlightedWeakness && (
          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl border border-white/[0.08] bg-inset/75 px-4 py-2 text-xs">
            <span className="font-sans font-medium text-neutral-400">Weak spots:</span>
            <div className="break-all font-mono text-sm">
              {highlightSpans.map((span, i) => (
                <span
                  key={i}
                  title={span.reason}
                  className={
                    span.severity === 'critical'
                      ? 'border-b-2 border-red-400 bg-red-500/15 px-0.5 text-red-300'
                      : span.severity === 'warning'
                        ? 'border-b-2 border-amber-400 bg-amber-500/15 px-0.5 text-amber-300'
                        : 'text-neutral-200'
                  }
                >
                  {span.text}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Collapsible CSPRNG Password / Passphrase Generator */}
        {generatorOpen && (
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/25 bg-inset/95 p-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-white/[0.1] bg-void/50 p-0.5 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => {
                    setGenMode('passphrase');
                    handleGenerate('passphrase', genLength);
                  }}
                  className={`rounded-md px-3 py-1 transition-colors ${
                    genMode === 'passphrase'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  4-Word Passphrase
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGenMode('random');
                    handleGenerate('random', genLength);
                  }}
                  className={`rounded-md px-3 py-1 transition-colors ${
                    genMode === 'random'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Random Characters
                </button>
              </div>

              {genMode === 'random' && (
                <label className="flex items-center gap-2 pl-1 text-xs text-neutral-300">
                  <span>Length:</span>
                  <input
                    type="range"
                    min={12}
                    max={32}
                    value={genLength}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setGenLength(next);
                      handleGenerate('random', next);
                    }}
                    className="h-1.5 w-24 cursor-pointer accent-emerald-400"
                  />
                  <span className="w-6 font-mono font-semibold tabular-nums text-white">
                    {genLength}
                  </span>
                </label>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleGenerate()}
              className="btn-liquid-glass rounded-xl border-emerald-400/40 bg-emerald-500/15 px-3.5 py-1.5 font-sans text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Generate New</span>
            </button>
          </div>
        )}

        {/* Collapsible Personal Info Drawer */}
        {contextOpen && (
          <div
            ref={drawerRef}
            className="mt-3.5 rounded-xl border border-white/[0.12] bg-inset/95 p-3.5 shadow-[inset_0_2px_8px_rgba(0,0,0,0.65)]"
          >
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-300">
                <UserRound className="h-3.5 w-3.5" />
                <span>Optional: check if your password includes personal details</span>
              </div>
              {hasContext && (
                <button
                  type="button"
                  onClick={() => onContextChange({ firstName: '', birthYear: '', cityOrAlias: '' })}
                  className="font-mono text-[10px] uppercase tracking-[0.12em] text-neutral-400 hover:text-white"
                >
                  Reset
                </button>
              )}
            </div>
            <div className="grid gap-2.5 sm:grid-cols-3">
              <input
                type="text"
                value={context.firstName}
                onChange={(e) => onContextChange({ ...context, firstName: e.target.value })}
                placeholder="First name (e.g. Arjun)"
                autoComplete="off"
                className="input-obsidian w-full rounded-lg px-3 py-2 font-mono text-xs text-white placeholder:text-neutral-600"
              />
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={context.birthYear}
                onChange={(e) =>
                  onContextChange({
                    ...context,
                    birthYear: e.target.value.replace(/\D/g, ''),
                  })
                }
                placeholder="Birth year (e.g. 1998)"
                autoComplete="off"
                className="input-obsidian w-full rounded-lg px-3 py-2 font-mono text-xs text-white placeholder:text-neutral-600"
              />
              <input
                type="text"
                value={context.cityOrAlias}
                onChange={(e) => onContextChange({ ...context, cityOrAlias: e.target.value })}
                placeholder="City or nickname (e.g. Mumbai)"
                autoComplete="off"
                className="input-obsidian w-full rounded-lg px-3 py-2 font-mono text-xs text-white placeholder:text-neutral-600"
              />
            </div>

            {hasContext && (
              <div className="mt-2.5 flex items-center gap-2 text-xs">
                {password.length === 0 ? (
                  <span className="text-neutral-400">
                    Type a password above to check if any of these details appear inside it.
                  </span>
                ) : audit.diagnostics.some((d) => d.category === 'context' && d.code === 'CTX_PROFILE') ? (
                  <span className="font-medium text-red-400">
                    Match found! Your password contains personal info from these fields.
                  </span>
                ) : (
                  <span className="font-medium text-emerald-400">
                    Good — none of these personal details were found in your current password.
                  </span>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Separate Box 2: Analytics & Results Card */}
      <section
        aria-label="Password Safety Analytics"
        className={`glass-panel rounded-2xl p-4 transition-colors duration-300 sm:p-6 ${meta.panelBorder}`}
      >

      {/* Color-Coded 5-Segment Strength Bar & Stats */}
      <div className="mb-3.5 rounded-xl border border-hairline bg-surface-1/75 p-4">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`rounded-full border px-3 py-0.5 font-sans text-xs font-semibold uppercase tracking-[0.06em] ${meta.badge}`}
            >
              {audit.strengthLabel}
            </span>
            <span className="text-sm text-neutral-300">{meta.hint}</span>
          </div>

          <div className="flex items-baseline gap-3 font-mono">
            <div className="flex items-baseline gap-1.5">
              <span
                ref={entropyNumberRef}
                className={`text-2xl font-bold tabular-nums transition-colors ${meta.text}`}
              >
                0.0
              </span>
              <span className="font-sans text-xs font-medium text-neutral-400">
                / 100+ score
              </span>
            </div>
          </div>
        </div>

        <div
          className="grid grid-cols-5 gap-2"
          role="progressbar"
          aria-valuenow={password.length === 0 ? 0 : audit.score + 1}
          aria-valuemin={0}
          aria-valuemax={5}
          aria-label="Password strength score"
        >
          {[0, 1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="relative h-2.5 overflow-hidden rounded-full border border-white/[0.08] bg-inset"
            >
              <div
                ref={(el) => {
                  segmentRefs.current[idx] = el;
                }}
                className={`h-full w-full rounded-full transition-colors duration-300 ${meta.bar}`}
                style={{ transform: 'scaleX(0)', transformOrigin: 'left center' }}
              />
            </div>
          ))}
        </div>

        {/* Simple Character Count Strip */}
        <div className="mt-3 grid grid-cols-3 gap-2 text-xs sm:grid-cols-5">
          {[
            { label: 'Length', value: audit.charset.length },
            { label: 'a-z', value: audit.charset.lowercase },
            { label: 'A-Z', value: audit.charset.uppercase },
            { label: '0-9', value: audit.charset.digits },
            { label: '!@#', value: audit.charset.symbols + audit.charset.unicode },
          ].map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between gap-1 rounded-lg border border-white/[0.06] bg-inset/75 px-2.5 py-2 sm:px-3"
            >
              <span className="truncate font-sans font-medium text-neutral-400">{item.label}</span>
              <span
                className={`font-mono text-sm tabular-nums font-semibold ${
                  item.value > 0 ? 'text-white' : 'text-neutral-600'
                }`}
              >
                {item.value}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Color-Coded Known Data Leak Check Strip */}
      <div
        className={`mb-4 flex flex-col gap-3 rounded-xl border px-3.5 py-3 transition-colors duration-300 sm:flex-row sm:items-center sm:justify-between sm:px-4 ${breachContainerClasses}`}
      >
        <div className="flex min-w-0 items-start gap-2.5 sm:items-center sm:gap-3">
          {breachIsBad ? (
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-400 sm:mt-0" />
          ) : breachIsGood ? (
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400 sm:mt-0" />
          ) : breach.state === 'offline' || offlineMode ? (
            <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-400 sm:mt-0" />
          ) : (
            <Radar
              className={`mt-0.5 h-4 w-4 shrink-0 text-neutral-400 sm:mt-0 ${
                breachIsChecking ? 'animate-pulse text-amber-400' : ''
              }`}
            />
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 font-sans text-xs">
              <span
                className={
                  breachIsBad
                    ? 'font-semibold text-red-300'
                    : breachIsGood
                      ? 'font-semibold text-emerald-300'
                      : 'font-semibold text-neutral-200'
                }
              >
                Known Data Leak Check
              </span>
              {breach.prefix && (
                <span className="rounded border border-white/15 bg-void/50 px-1.5 py-0.5 font-mono text-[11px] text-neutral-300">
                  CODE: {breach.prefix}
                </span>
              )}
            </div>
            <p className="mt-0.5 break-words font-sans text-xs text-neutral-300/90">
              {breach.message}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
          <button
            type="button"
            onClick={() => setPrivacyOpen((p) => !p)}
            aria-expanded={privacyOpen}
            className="btn-liquid-glass rounded-full px-2.5 py-1 font-sans text-[11px] font-medium text-neutral-300"
            title="Inspect exact data sent over the network"
          >
            <Terminal className="h-3 w-3" />
            <span>Proof of Privacy</span>
          </button>

          <span
            className={`shrink-0 rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] ${breachPillClasses}`}
          >
            {breachIsBad
              ? `EXPOSED (${breach.count.toLocaleString()})`
              : breachIsGood
                ? 'SAFE'
                : breachIsChecking
                  ? 'CHECKING...'
                  : breach.state === 'offline'
                    ? 'OFFLINE'
                    : breach.state === 'error'
                      ? 'UNAVAILABLE'
                      : 'STANDBY'}
          </span>
        </div>
      </div>

      {/* Live "Proof of Privacy" Inspector Drawer */}
      {privacyOpen && (
        <div className="mb-4 rounded-xl border border-emerald-500/25 bg-inset/90 px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] text-neutral-200">
              {offlineMode || !breach.prefix
                ? 'OUTGOING REQUEST: NONE (0 network requests sent)'
                : `GET https://api.pwnedpasswords.com/range/${breach.prefix}`}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 font-sans text-[11px] font-medium text-emerald-300">
              <CheckCircle2 className="h-3 w-3" />
              0 bytes of your real password sent
            </span>
          </div>
          <p className="mt-1.5 text-[11px] text-neutral-400">
            Only the first 5 characters of a local SHA-1 hash leave your browser. The rest of the
            matching happens completely offline inside your device memory.
          </p>
        </div>
      )}

      {/* Bottom Area: Friendly 3-Step Quick Start when empty, Live Results when typing */}
      {password.length === 0 ? (
        <div className="space-y-4">
          {/* 3 Simple Steps */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white/[0.08] bg-inset/65 p-3.5">
              <div className="mb-1.5 flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white/20 bg-white/[0.08] font-mono text-xs font-semibold text-white">
                  1
                </span>
                <h2 className="text-sm font-semibold text-white">Type or Tap</h2>
              </div>
              <p className="text-xs leading-relaxed text-neutral-400">
                Type any password above, or tap an example below to see how it works in 1 second.
              </p>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-inset/65 p-3.5">
              <div className="mb-1.5 flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white/20 bg-white/[0.08] font-mono text-xs font-semibold text-white">
                  2
                </span>
                <h2 className="text-sm font-semibold text-white">Check Your Color</h2>
              </div>
              <p className="text-xs leading-relaxed text-neutral-400">
                <span className="font-medium text-red-400">Red</span> = risky,{' '}
                <span className="font-medium text-amber-400">Yellow</span> = okay,{' '}
                <span className="font-medium text-emerald-400">Green</span> = safe + leak check.
              </p>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-inset/65 p-3.5">
              <div className="mb-1.5 flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white/20 bg-white/[0.08] font-mono text-xs font-semibold text-white">
                  3
                </span>
                <h2 className="text-sm font-semibold text-white">Upgrade in 1 Click</h2>
              </div>
              <p className="text-xs leading-relaxed text-neutral-400">
                Grab a stronger version or let us make a brand-new safe password for you.
              </p>
            </div>
          </div>

          {/* One-Tap Examples & Instant Generate for Lazy Users */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-inset/50 px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-neutral-400">Try an example:</span>
              {[
                { label: 'P@ssw0rd123', tone: 'text-red-300 border-red-500/30 bg-red-500/10' },
                { label: 'Summer2026!', tone: 'text-amber-300 border-amber-400/30 bg-amber-500/10' },
                {
                  label: 'river-lamp-cloud-stone',
                  tone: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10',
                },
              ].map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => {
                    onPasswordChange(sample.label);
                    setRevealed(true);
                  }}
                  className={`rounded-full border px-3 py-1 font-mono text-xs transition-transform hover:scale-[1.03] active:scale-95 ${sample.tone}`}
                >
                  {sample.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                handleGenerate('passphrase');
                setGeneratorOpen(true);
              }}
              className="btn-liquid-glass rounded-full border-emerald-400/40 bg-emerald-500/15 px-4 py-1.5 font-sans text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25"
            >
              <Dices className="h-3.5 w-3.5" />
              <span>Make a Strong One for Me</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Left: How Long Would It Take to Crack? */}
          <div className="lg:col-span-7">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2 font-sans text-xs font-semibold text-neutral-300">
                <Cpu className="h-4 w-4" />
                <span>How Long Would It Take a Hacker?</span>
              </div>
              <span className="font-mono text-[11px] text-neutral-500">
                {audit.computeDurationMs > 0 ? `${audit.computeDurationMs} ms` : 'Ready'}
              </span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-hairline bg-surface-1/60">
              <table className="w-full min-w-[290px] text-left text-[13px]">
                <thead>
                  <tr className="border-b border-hairline bg-inset/80 font-sans text-xs font-medium text-neutral-400">
                    <th className="px-2.5 py-2.5 font-medium sm:px-3.5">Website Type</th>
                    <th className="whitespace-nowrap px-2.5 py-2.5 text-right font-medium sm:px-3.5">
                      Crack Time
                    </th>
                    <th className="whitespace-nowrap px-2.5 py-2.5 text-right font-medium sm:px-3.5">
                      Safety
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {audit.kdfMatrix.map((row) => (
                    <tr key={row.id} className="transition-colors hover:bg-white/[0.025]">
                      <td className="px-2.5 py-2.5 font-medium text-neutral-100 sm:px-3.5 sm:py-3">
                        {KDF_FRIENDLY_LABELS[row.id] ?? row.algorithm}
                      </td>
                      <td className="whitespace-nowrap px-2.5 py-2.5 text-right font-mono font-semibold tabular-nums text-white sm:px-3.5 sm:py-3">
                        {row.formattedTime}
                      </td>
                      <td className="whitespace-nowrap px-2.5 py-2.5 text-right sm:px-3.5 sm:py-3">
                        <span
                          className={`inline-block rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-[0.06em] ${kdfBadgeClasses(
                            row.resistanceLabel
                          )}`}
                        >
                          {row.resistanceLabel}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right: Tabbed What We Found / 3 Stronger Upgrades (Zero Scroll!) */}
          <div className="lg:col-span-5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="inline-flex rounded-lg border border-white/[0.1] bg-inset p-0.5 font-sans text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setRightTab('findings')}
                  className={`rounded-md px-3 py-1 transition-colors ${
                    rightTab === 'findings'
                      ? 'bg-white/12 text-white'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  What We Found ({audit.diagnostics.length})
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab('upgrades')}
                  className={`inline-flex items-center gap-1 rounded-md px-3 py-1 transition-colors ${
                    rightTab === 'upgrades'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : hasUpgrades
                        ? 'text-emerald-400 hover:text-emerald-300'
                        : 'text-neutral-500 hover:text-neutral-300'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Upgrades{hasUpgrades ? ` (${audit.hardenerSuggestions.length})` : ''}</span>
                </button>
              </div>
            </div>

            {rightTab === 'upgrades' ? (
              <SmartHardener
                suggestions={audit.hardenerSuggestions}
                onTestUpgrade={(candidate) => {
                  onTestUpgrade(candidate);
                  setRightTab('findings');
                }}
                onPractice={(candidate, title) => setDrillTarget({ candidate, title })}
              />
            ) : (
              <div className="flex flex-col gap-2 lg:max-h-[240px] lg:overflow-y-auto lg:pr-1">
                {audit.diagnostics.map((diag) => (
                  <div
                    key={diag.id}
                    className={`rounded-xl border px-3 py-2.5 ${
                      diag.severity === 'critical'
                        ? 'border-red-500/35 bg-red-500/[0.07]'
                        : diag.severity === 'warning'
                          ? 'border-amber-400/30 bg-amber-500/[0.06]'
                          : diag.severity === 'pass'
                            ? 'border-emerald-500/30 bg-emerald-500/[0.06]'
                            : 'border-hairline bg-inset/70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2">
                        <div className="mt-0.5">
                          <DiagnosticIcon severity={diag.severity} />
                        </div>
                        <div className="min-w-0">
                          <span className="text-[13px] font-semibold text-neutral-100">
                            {diag.label}
                          </span>
                          <p className="mt-0.5 text-xs leading-relaxed text-neutral-400">
                            {diag.detail}
                          </p>
                        </div>
                      </div>
                      {diag.penaltyBits > 0 && (
                        <span className="shrink-0 font-mono text-[10px] font-semibold tabular-nums text-red-400">
                          -{diag.penaltyBits}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
      </section>

      {/* Keyboard Shortcuts Hint (desktop / physical keyboard only) */}
      <div className="hidden flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-neutral-500 md:flex">
        <span><kbd className="rounded border border-white/15 bg-inset px-1.5 py-0.5 font-mono text-[10px] text-neutral-300">/</kbd> focus input</span>
        <span><kbd className="rounded border border-white/15 bg-inset px-1.5 py-0.5 font-mono text-[10px] text-neutral-300">Esc</kbd> clear</span>
        <span><kbd className="rounded border border-white/15 bg-inset px-1.5 py-0.5 font-mono text-[10px] text-neutral-300">Ctrl+Enter</kbd> show/hide</span>
        <span><kbd className="rounded border border-white/15 bg-inset px-1.5 py-0.5 font-mono text-[10px] text-neutral-300">T</kbd> switch theme</span>
      </div>

      {drillTarget && (
        <MemoryDrillModal
          target={drillTarget.candidate}
          title={drillTarget.title}
          onClose={() => setDrillTarget(null)}
        />
      )}
    </div>
  );
}
