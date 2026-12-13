export type StrengthScore = 0 | 1 | 2 | 3 | 4;

export type StrengthLabel = 'Empty' | 'Critical' | 'Weak' | 'Fair' | 'Strong' | 'Fortified';

export type DiagnosticSeverity = 'critical' | 'warning' | 'info' | 'pass';

export type DiagnosticCategory =
  | 'dictionary'
  | 'leetspeak'
  | 'sequence'
  | 'spatial'
  | 'context'
  | 'length'
  | 'charset'
  | 'repetition'
  | 'breach';

export interface AuditDiagnostic {
  id: string;
  category: DiagnosticCategory;
  severity: DiagnosticSeverity;
  code: string;
  label: string;
  detail: string;
  penaltyBits: number;
  matchedFragment?: string;
}

export interface CharsetBreakdown {
  length: number;
  lowercase: number;
  uppercase: number;
  digits: number;
  symbols: number;
  unicode: number;
  poolSize: number;
  rawEntropyBits: number;
}

export interface KdfCrackRow {
  id: 'fast-hash' | 'ntlm-sha256' | 'bcrypt-10' | 'argon2id';
  algorithm: string;
  hardwareProfile: string;
  guessesPerSecond: number;
  estimatedSeconds: number;
  formattedTime: string;
  resistanceLabel: 'Instant' | 'Minutes' | 'Hours/Days' | 'Months/Years' | 'Centuries+';
}

export interface HardenerSuggestion {
  tier: '01' | '02' | '03';
  id: 'interleave' | 'passphrase' | 'site-template';
  title: string;
  subtitle: string;
  candidate: string;
  rationale: string;
  estimatedBits: number;
  testableValue: string;
}

export type BreachState =
  | 'idle'
  | 'checking'
  | 'clean'
  | 'compromised'
  | 'offline'
  | 'error';

export interface BreachResult {
  state: BreachState;
  prefix: string | null;
  suffixChecked: boolean;
  count: number;
  message: string;
}

export interface UserContextInput {
  firstName: string;
  birthYear: string;
  cityOrAlias: string;
}

export interface AuditResult {
  passwordLength: number;
  score: StrengthScore;
  strengthLabel: StrengthLabel;
  rawEntropyBits: number;
  effectiveEntropyBits: number;
  penaltyBits: number;
  normalizedLeet: string;
  charset: CharsetBreakdown;
  kdfMatrix: KdfCrackRow[];
  diagnostics: AuditDiagnostic[];
  hardenerSuggestions: HardenerSuggestion[];
  analyzedAtMs: number;
  computeDurationMs: number;
}

export type WorkerInboundMessage =
  | {
      type: 'AUDIT';
      requestId: number;
      password: string;
      context: UserContextInput;
    }
  | {
      type: 'BREACH_CHECK';
      requestId: number;
      password: string;
      offlineMode: boolean;
    };

export type WorkerOutboundMessage =
  | {
      type: 'AUDIT_RESULT';
      requestId: number;
      result: AuditResult;
    }
  | {
      type: 'BREACH_RESULT';
      requestId: number;
      result: BreachResult;
    };
