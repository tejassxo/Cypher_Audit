import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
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

function getSimpleVerdict(length: number, score: number): string {
  if (length === 0) return 'Waiting';
  if (score === 0) return 'Very Weak';
  if (score === 1) return 'Weak';
  if (score === 2) return 'Okay';
  if (score === 3) return 'Strong';
  return 'Very Strong';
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
    hint: 'Type a password above or tap an example below.',
  },
  red: {
    text: 'text-red-400',
    bar: 'bg-red-500',
    panelBorder: 'border-red-500/35',
    inputFocus: 'border-red-500/55 focus:border-red-400',
    badge: 'border-red-500/40 bg-red-500/15 text-red-300',
    hint: 'Too easy to guess — pick a stronger one on the right.',
  },
  yellow: {
    text: 'text-amber-400',
    bar: 'bg-amber-400',
    panelBorder: 'border-amber-400/35',
    inputFocus: 'border-amber-400/55 focus:border-amber-300',
    badge: 'border-amber-400/40 bg-amber-500/15 text-amber-300',
    hint: 'Okay, but adding a few more characters will make it much safer.',
  },
  green: {
    text: 'text-emerald-400',
    bar: 'bg-emerald-400',
    panelBorder: 'border-emerald-500/35',
    inputFocus: 'border-emerald-400/55 focus:border-emerald-300',
    badge: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
    hint: 'Great job — very hard for hackers to guess.',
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
    return <ShieldAlert className="h-4 w-4 shrink-0 text-red-400" />;
  if (severity === 'warning')
    return <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />;
  if (severity === 'pass')
    return <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />;
  return <Info className="h-4 w-4 shrink-0 text-neutral-400" />;
}

interface HighlightSpan {
  text: string;
  severity: 'none' | 'warning' | 'critical';
  reason?: string;
}

function buildHighlightSpans(password: string, diagnostics: AuditDiagnostic[]): HighlightSpan[] {
  if (!password) return [];
  const marks: Array<{
    start: number;
    end: number;
    severity: 'warning' | 'critical';
    reason: string;
  }> = [];
  const lower = password.toLowerCase();

  for (const diag of diagnostics) {
    if (!diag.matchedFragment || (diag.severity !== 'critical' && diag.severity !== 'warning')) {
      continue;
    }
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
  const [techOpen, setTechOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [drillTarget, setDrillTarget] = useState<{ candidate: string; title: string } | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const segmentRefs = useRef<Array<HTMLDivElement | null>>([]);
  const drawerRef = useRef<HTMLDivElement | null>(null);

  const activeSegments = password.length === 0 ? 0 : audit.score + 1;
  const tone = getStrengthTone(password.length, audit.score);
  const meta = TONE_META[tone];
  const verdict = getSimpleVerdict(password.length, audit.score);

  // Typical modern protected-site crack time for plain-English summary
  const typicalCrackTime =
    audit.kdfMatrix.find((r) => r.id === 'bcrypt-10')?.formattedTime ?? '—';

  const highlightSpans = useMemo(
    () => buildHighlightSpans(password, audit.diagnostics),
    [password, audit.diagnostics]
  );
  const hasHighlightedWeakness = highlightSpans.some((s) => s.severity !== 'none');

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

  const breachHeadline = breachIsBad
    ? `Unsafe — leaked ${breach.count.toLocaleString()} times in past hacks`
    : breachIsGood
      ? 'Safe — not found in any known data leaks'
      : breachIsChecking
        ? 'Checking known data leaks privately...'
        : breach.state === 'offline'
          ? 'Offline Mode — leak check paused'
          : 'Leak check unavailable right now';

  return (
    <div aria-label="Private Password Checker" className="flex flex-col gap-4">
      {/* BOX 1: Simple, Big Password Input */}
      <section
        aria-label="Password Input"
        className={`glass-panel rounded-2xl p-4 transition-colors duration-300 sm:p-6 ${meta.panelBorder}`}
      >
        <div className="mb-3.5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <KeyRound
              className={`h-4 w-4 shrink-0 ${tone === 'neutral' ? 'text-neutral-300' : meta.text}`}
            />
            <h1 className="font-sans text-lg font-semibold tracking-tight text-white sm:text-xl">
              Check Your Password
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                handleGenerate('passphrase');
                setGeneratorOpen((v) => !v);
                setContextOpen(false);
              }}
              className="btn-liquid-glass rounded-full border-emerald-400/35 bg-emerald-500/15 px-3.5 py-1.5 font-sans text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25"
            >
              <Dices className="h-3.5 w-3.5" />
              <span>Make One for Me</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setContextOpen((v) => !v);
                setGeneratorOpen(false);
              }}
              aria-expanded={contextOpen}
              className={`btn-liquid-glass rounded-full px-3.5 py-1.5 font-sans text-xs font-medium ${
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

        {/* Giant, Easy-to-Use Input */}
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
            placeholder="Type any password here..."
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            className={`input-obsidian min-h-[62px] w-full rounded-2xl py-4 pl-11 pr-24 font-mono text-base text-white transition-colors placeholder:font-sans placeholder:text-sm placeholder:text-neutral-500 sm:min-h-[82px] sm:py-6 sm:pl-14 sm:pr-28 sm:text-2xl sm:placeholder:text-lg lg:min-h-[88px] lg:py-6 lg:pl-16 lg:pr-32 lg:text-3xl ${meta.inputFocus}`}
          />
          <div className="absolute inset-y-0 right-2 flex items-center gap-1 sm:right-3 sm:gap-1.5">
            {password.length > 0 && (
              <button
                type="button"
                onClick={() => onPasswordChange('')}
                aria-label="Clear password input"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-neutral-400 transition-colors hover:bg-white/[0.08] hover:text-white sm:h-11 sm:w-11"
              >
                <X className="h-4 w-4 sm:h-5 sm:w-5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setRevealed((r) => !r)}
              aria-label={revealed ? 'Hide password' : 'Show password'}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.06] text-neutral-200 transition-colors hover:bg-white/[0.14] hover:text-white sm:h-11 sm:w-11"
            >
              {revealed ? (
                <EyeOff className="h-4 w-4 sm:h-5 sm:w-5" />
              ) : (
                <Eye className="h-4 w-4 sm:h-5 sm:w-5" />
              )}
            </button>
          </div>
        </div>

        {/* Inline Weakness Highlighter (when password is shown) */}
        {revealed && password.length > 0 && hasHighlightedWeakness && (
          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl border border-white/[0.08] bg-inset/75 px-4 py-2 text-xs">
            <span className="font-medium text-neutral-400">Weak parts:</span>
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

        {/* Simple Generator Options */}
        {generatorOpen && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/25 bg-inset/95 p-3.5">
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
                  4 Easy Words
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
                  Random Mix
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
              className="btn-liquid-glass rounded-xl border-emerald-400/40 bg-emerald-500/15 px-3.5 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Another One</span>
            </button>
          </div>
        )}

        {/* Optional Personal Info Drawer */}
        {contextOpen && (
          <div
            ref={drawerRef}
            className="mt-3 rounded-xl border border-white/[0.12] bg-inset/95 p-3.5"
          >
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-neutral-300">
                <UserRound className="h-3.5 w-3.5" />
                <span>Check if your password uses personal details:</span>
              </div>
              {hasContext && (
                <button
                  type="button"
                  onClick={() => onContextChange({ firstName: '', birthYear: '', cityOrAlias: '' })}
                  className="text-xs text-neutral-400 hover:text-white"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="grid gap-2.5 sm:grid-cols-3">
              <input
                type="text"
                value={context.firstName}
                onChange={(e) => onContextChange({ ...context, firstName: e.target.value })}
                placeholder="Your name (e.g. Tejas)"
                autoComplete="off"
                className="input-obsidian w-full rounded-lg px-3 py-2 text-xs text-white placeholder:text-neutral-600"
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
                placeholder="Birth year (e.g. 2006)"
                autoComplete="off"
                className="input-obsidian w-full rounded-lg px-3 py-2 text-xs text-white placeholder:text-neutral-600"
              />
              <input
                type="text"
                value={context.cityOrAlias}
                onChange={(e) => onContextChange({ ...context, cityOrAlias: e.target.value })}
                placeholder="City or nickname"
                autoComplete="off"
                className="input-obsidian w-full rounded-lg px-3 py-2 text-xs text-white placeholder:text-neutral-600"
              />
            </div>

            {hasContext && (
              <div className="mt-2.5 text-xs">
                {password.length === 0 ? (
                  <span className="text-neutral-400">
                    Now type a password above to test against these details.
                  </span>
                ) : audit.diagnostics.some(
                    (d) => d.category === 'context' && d.code === 'CTX_PROFILE'
                  ) ? (
                  <span className="font-medium text-red-400">
                    Warning: your password includes personal info from above!
                  </span>
                ) : (
                  <span className="font-medium text-emerald-400">
                    Good — none of these details appear in your password.
                  </span>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* BOX 2: Clean, Plain-English Result Card */}
      <section
        aria-label="Password Result"
        className={`glass-panel rounded-2xl p-4 transition-colors duration-300 sm:p-6 ${meta.panelBorder}`}
      >
        {password.length === 0 ? (
          /* Ultra-Simple Empty State */
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-white/[0.08] bg-inset/65 p-3.5">
                <div className="mb-1 flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white/20 bg-white/[0.08] text-xs font-bold text-white">
                    1
                  </span>
                  <h2 className="text-sm font-semibold text-white">Type or Tap</h2>
                </div>
                <p className="text-xs leading-relaxed text-neutral-400">
                  Type a password above, or tap a quick example below.
                </p>
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-inset/65 p-3.5">
                <div className="mb-1 flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white/20 bg-white/[0.08] text-xs font-bold text-white">
                    2
                  </span>
                  <h2 className="text-sm font-semibold text-white">See Your Color</h2>
                </div>
                <p className="text-xs leading-relaxed text-neutral-400">
                  <span className="font-medium text-red-400">Red</span> = weak,{' '}
                  <span className="font-medium text-amber-400">Yellow</span> = okay,{' '}
                  <span className="font-medium text-emerald-400">Green</span> = safe.
                </p>
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-inset/65 p-3.5">
                <div className="mb-1 flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white/20 bg-white/[0.08] text-xs font-bold text-white">
                    3
                  </span>
                  <h2 className="text-sm font-semibold text-white">Copy a Better One</h2>
                </div>
                <p className="text-xs leading-relaxed text-neutral-400">
                  Get stronger options in 1 click—nothing is ever saved or sent.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-inset/50 px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-neutral-400">Tap to try:</span>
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
            </div>
          </div>
        ) : (
          /* Simple, Clear Active Results */
          <div className="space-y-4">
            {/* 1. Big Verdict + 5-Segment Color Bar + Plain Crack Time */}
            <div className="rounded-xl border border-hairline bg-surface-1/75 p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`rounded-full border px-3 py-0.5 text-xs font-semibold uppercase tracking-wide ${meta.badge}`}
                  >
                    {verdict}
                  </span>
                  <span className="text-sm text-neutral-200">{meta.hint}</span>
                </div>

                <div className="text-xs text-neutral-400 sm:text-sm">
                  Time to crack:{' '}
                  <span className={`font-semibold ${meta.text}`}>{typicalCrackTime}</span>
                </div>
              </div>

              <div
                className="grid grid-cols-5 gap-2"
                role="progressbar"
                aria-valuenow={audit.score + 1}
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
            </div>

            {/* 2. Simple Leak Check Banner */}
            <div
              className={`flex flex-col gap-2 rounded-xl border px-4 py-3 transition-colors duration-300 sm:flex-row sm:items-center sm:justify-between ${breachContainerClasses}`}
            >
              <div className="flex items-center gap-2.5">
                {breachIsBad ? (
                  <ShieldAlert className="h-4 w-4 shrink-0 text-red-400" />
                ) : breachIsGood ? (
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                ) : breach.state === 'offline' || offlineMode ? (
                  <WifiOff className="h-4 w-4 shrink-0 text-amber-400" />
                ) : (
                  <Radar
                    className={`h-4 w-4 shrink-0 text-neutral-400 ${
                      breachIsChecking ? 'animate-pulse text-amber-400' : ''
                    }`}
                  />
                )}
                <span
                  className={`text-sm font-medium ${
                    breachIsBad
                      ? 'text-red-300'
                      : breachIsGood
                        ? 'text-emerald-300'
                        : 'text-neutral-200'
                  }`}
                >
                  {breachHeadline}
                </span>
              </div>

              <span className="text-xs text-neutral-400">
                Checked privately in your browser
              </span>
            </div>

            {/* 3. Simple 2-Column Split: "Why?" + "Better Passwords" */}
            <div className="grid gap-4 lg:grid-cols-2">
              {/* Left: Plain-English Findings */}
              <div>
                <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-400">
                  Why? ({audit.diagnostics.length})
                </h2>
                <div className="flex flex-col gap-2 lg:max-h-[210px] lg:overflow-y-auto lg:pr-1">
                  {audit.diagnostics.map((diag) => (
                    <div
                      key={diag.id}
                      className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 ${
                        diag.severity === 'critical'
                          ? 'border-red-500/35 bg-red-500/[0.07]'
                          : diag.severity === 'warning'
                            ? 'border-amber-400/30 bg-amber-500/[0.06]'
                            : diag.severity === 'pass'
                              ? 'border-emerald-500/30 bg-emerald-500/[0.06]'
                              : 'border-hairline bg-inset/70'
                      }`}
                    >
                      <div className="mt-0.5">
                        <DiagnosticIcon severity={diag.severity} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-neutral-100">{diag.label}</div>
                        <p className="mt-0.5 text-xs leading-relaxed text-neutral-400">
                          {diag.detail}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right: Ready-to-Use Better Passwords */}
              <div>
                <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-400">
                  Better Passwords You Can Use
                </h2>
                <SmartHardener
                  suggestions={audit.hardenerSuggestions}
                  onTestUpgrade={onTestUpgrade}
                  onPractice={(candidate, title) => setDrillTarget({ candidate, title })}
                />
              </div>
            </div>

            {/* 4. Optional Collapsible Technical Details (Collapsed by Default) */}
            <div className="border-t border-white/[0.08] pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setTechOpen((v) => !v)}
                  aria-expanded={techOpen}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-400 transition-colors hover:text-white"
                >
                  {techOpen ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                  <span>{techOpen ? 'Hide Technical Details' : 'Show Technical Details'}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleAutoClear}
                  aria-pressed={autoClearEnabled}
                  className="inline-flex items-center gap-1.5 text-xs text-neutral-500 transition-colors hover:text-neutral-200"
                >
                  <Clock className="h-3.5 w-3.5" />
                  <span>
                    {autoClearEnabled
                      ? autoClearSeconds !== null
                        ? `Auto-clears in ${autoClearSeconds}s`
                        : 'Auto-Clear: 60s'
                      : 'Auto-Clear: Off'}
                  </span>
                </button>
              </div>

              {techOpen && (
                <div className="mt-3 space-y-3 rounded-xl border border-white/[0.08] bg-inset/70 p-3.5">
                  {/* Character counts */}
                  <div className="grid grid-cols-3 gap-2 text-xs sm:grid-cols-6">
                    {[
                      { label: 'Length', value: audit.charset.length },
                      { label: 'a-z', value: audit.charset.lowercase },
                      { label: 'A-Z', value: audit.charset.uppercase },
                      { label: '0-9', value: audit.charset.digits },
                      { label: '!@#', value: audit.charset.symbols + audit.charset.unicode },
                      { label: 'Score', value: `${audit.effectiveEntropyBits.toFixed(0)}b` },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-void/40 px-2.5 py-1.5"
                      >
                        <span className="text-neutral-400">{item.label}</span>
                        <span className="font-mono font-semibold text-white">{item.value}</span>
                      </div>
                    ))}
                  </div>

                  {/* 4-Row KDF Table */}
                  <div className="overflow-x-auto rounded-xl border border-hairline bg-surface-1/60">
                    <table className="w-full min-w-[290px] text-left text-xs">
                      <thead>
                        <tr className="border-b border-hairline bg-inset/80 text-neutral-400">
                          <th className="px-3 py-2 font-medium">Website Type</th>
                          <th className="hidden px-3 py-2 font-medium sm:table-cell">Method</th>
                          <th className="px-3 py-2 text-right font-medium">Crack Time</th>
                          <th className="px-3 py-2 text-right font-medium">Safety</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {audit.kdfMatrix.map((row) => (
                          <tr key={row.id}>
                            <td className="px-3 py-2 text-neutral-200">
                              {KDF_FRIENDLY_LABELS[row.id] ?? row.algorithm}
                            </td>
                            <td className="hidden px-3 py-2 font-mono text-neutral-500 sm:table-cell">
                              {row.algorithm}
                            </td>
                            <td className="px-3 py-2 text-right font-mono font-semibold text-white">
                              {row.formattedTime}
                            </td>
                            <td className="px-3 py-2 text-right">
                              <span
                                className={`inline-block rounded-full border px-2 py-0.5 text-[10px] uppercase ${kdfBadgeClasses(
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

                  {/* Proof of Privacy */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setPrivacyOpen((p) => !p)}
                      className="btn-liquid-glass rounded-full px-3 py-1 text-[11px] font-medium text-neutral-300"
                    >
                      <Terminal className="h-3 w-3" />
                      <span>Proof of Privacy</span>
                    </button>
                    <span className="font-mono text-[11px] text-neutral-500">
                      {audit.computeDurationMs} ms local compute
                    </span>
                  </div>

                  {privacyOpen && (
                    <div className="rounded-lg border border-emerald-500/25 bg-void/50 px-3 py-2 font-mono text-[11px] text-neutral-300">
                      {offlineMode || !breach.prefix
                        ? 'OUTGOING REQUEST: NONE (0 network requests sent)'
                        : `GET https://api.pwnedpasswords.com/range/${breach.prefix} · 0 bytes of password sent`}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Keyboard Shortcuts Hint (desktop only) */}
      <div className="hidden flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-neutral-500 md:flex">
        <span>
          <kbd className="rounded border border-white/15 bg-inset px-1.5 py-0.5 font-mono text-[10px] text-neutral-300">
            /
          </kbd>{' '}
          focus
        </span>
        <span>
          <kbd className="rounded border border-white/15 bg-inset px-1.5 py-0.5 font-mono text-[10px] text-neutral-300">
            Esc
          </kbd>{' '}
          clear
        </span>
        <span>
          <kbd className="rounded border border-white/15 bg-inset px-1.5 py-0.5 font-mono text-[10px] text-neutral-300">
            Ctrl+Enter
          </kbd>{' '}
          show/hide
        </span>
        <span>
          <kbd className="rounded border border-white/15 bg-inset px-1.5 py-0.5 font-mono text-[10px] text-neutral-300">
            T
          </kbd>{' '}
          theme
        </span>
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
