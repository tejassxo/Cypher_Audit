import type {
  AuditDiagnostic,
  AuditResult,
  BreachResult,
  CharsetBreakdown,
  HardenerSuggestion,
  KdfCrackRow,
  StrengthLabel,
  StrengthScore,
  UserContextInput,
  WorkerInboundMessage,
  WorkerOutboundMessage,
} from '../types/audit';

const COMMON_PASSWORDS = new Set([
  'password',
  'password1',
  'password123',
  'passw0rd',
  'p@ssword',
  'p@ssw0rd',
  '123456',
  '12345678',
  '123456789',
  '1234567890',
  'qwerty',
  'qwertyuiop',
  'qwerty123',
  'letmein',
  'welcome',
  'welcome1',
  'monkey',
  'dragon',
  'master',
  'shadow',
  'superman',
  'batman',
  'trustno1',
  'iloveyou',
  'sunshine',
  'princess',
  'football',
  'baseball',
  'admin',
  'admin123',
  'administrator',
  'root',
  'toor',
  'changeme',
  'secret',
  'login',
  'access',
  'hunter2',
  'starwars',
  'linkedin',
  'google',
  'summer',
  'winter',
  'spring',
  'autumn',
  'freedom',
  'whatever',
  'ashley',
  'michael',
  'charlie',
  'jessica',
  'jordan',
  'daniel',
  'abc123',
  'zaq12wsx',
  '1qaz2wsx',
]);

const COMMON_WORDS = new Set([
  'shadow',
  'cipher',
  'cypher',
  'secret',
  'secure',
  'shield',
  'silver',
  'golden',
  'market',
  'garden',
  'window',
  'bridge',
  'street',
  'planet',
  'forest',
  'desert',
  'ocean',
  'river',
  'mountain',
  'valley',
  'winter',
  'summer',
  'spring',
  'autumn',
  'coffee',
  'cookie',
  'butter',
  'pepper',
  'orange',
  'banana',
  'purple',
  'yellow',
  'castle',
  'knight',
  'falcon',
  'eagle',
  'tiger',
  'panther',
  'dragon',
  'phoenix',
  'legend',
  'master',
  'player',
  'hunter',
  'ranger',
  'wizard',
  'matrix',
  'system',
  'server',
  'client',
  'access',
  'portal',
  'login',
  'admin',
  'office',
  'studio',
  'camera',
  'travel',
  'flight',
  'rocket',
  'cosmos',
  'nebula',
  'galaxy',
  'signal',
  'vector',
  'matrix',
  'binary',
  'crypto',
  'socket',
  'kernel',
  'packet',
  'beacon',
  'tunnel',
  'monday',
  'friday',
  'sunday',
  'january',
  'october',
  'november',
  'december',
  'forever',
  'always',
  'happy',
  'lucky',
  'bright',
  'silent',
  'broken',
  'frozen',
  'hidden',
  'simple',
  'strong',
  'safety',
  'police',
  'family',
  'friend',
  'monkey',
  'rabbit',
  'flower',
  'school',
  'summer',
  'nature',
  'energy',
  'memory',
  'doctor',
  'artist',
  'writer',
  'singer',
  'driver',
  'butter',
  'cheese',
  'cookie',
  'guitar',
  'piano',
  'violin',
  'circle',
  'square',
  'mirror',
  'anchor',
  'compass',
  'lantern',
  'marble',
  'obsidian',
  'carbon',
  'quartz',
]);

const COMMON_NAMES = new Set([
  'james',
  'robert',
  'john',
  'michael',
  'david',
  'william',
  'richard',
  'joseph',
  'thomas',
  'charles',
  'christopher',
  'daniel',
  'matthew',
  'anthony',
  'mark',
  'donald',
  'steven',
  'paul',
  'andrew',
  'joshua',
  'kenneth',
  'kevin',
  'brian',
  'george',
  'mary',
  'patricia',
  'jennifer',
  'linda',
  'elizabeth',
  'barbara',
  'susan',
  'jessica',
  'sarah',
  'karen',
  'lisa',
  'nancy',
  'betty',
  'margaret',
  'sandra',
  'ashley',
  'kimberly',
  'emily',
  'donna',
  'michelle',
  'carol',
  'amanda',
  'melissa',
  'smith',
  'johnson',
  'williams',
  'brown',
  'jones',
  'garcia',
  'miller',
  'davis',
  'rodriguez',
  'martinez',
  'hernandez',
  'lopez',
  'wilson',
  'anderson',
  'taylor',
  'moore',
  'jackson',
  'martin',
  'lee',
  'perez',
  'thompson',
  'white',
  'harris',
  'sanchez',
  'clark',
  'rahul',
  'arjun',
  'priya',
  'rohan',
  'neha',
  'ananya',
  'vikram',
  'aditya',
  'alex',
  'jordan',
  'charlie',
]);

const PASSPHRASE_CORPUS = [
  'obsidian',
  'lantern',
  'harbor',
  'vector',
  'quartz',
  'timber',
  'cipher',
  'meadow',
  'beacon',
  'slate',
  'cobalt',
  'summit',
  'cedar',
  'anchor',
  'prism',
  'meridian',
  'horizon',
  'granite',
  'sparrow',
  'canvas',
  'fossil',
  'ripple',
  'orbit',
  'plume',
  'verdict',
  'glacier',
  'thistle',
  'tundra',
  'cinder',
  'ledger',
  'socket',
  'compass',
  'marble',
  'kernel',
  'shingle',
  'monolith',
  'paradox',
  'saffron',
  'pebble',
  'lattice',
  'bellows',
  'draft',
  'falcon',
  'hearth',
  'ivory',
  'jigsaw',
  'mantle',
  'narrow',
  'quarry',
  'redwood',
  'static',
  'turbine',
  'velvet',
  'walnut',
  'zenith',
  'archive',
];

const LEET_MAP: Record<string, string> = {
  '@': 'a',
  '4': 'a',
  '3': 'e',
  '1': 'i',
  '!': 'i',
  '0': 'o',
  '$': 's',
  '5': 's',
  '7': 't',
};

interface KeyCoord {
  x: number;
  y: number;
}

const QWERTY_COORDS: Record<string, KeyCoord> = (() => {
  const rows: Array<{ keys: string; offset: number }> = [
    { keys: '`1234567890-=', offset: 0 },
    { keys: 'qwertyuiop[]\\', offset: 0.5 },
    { keys: "asdfghjkl;'", offset: 0.75 },
    { keys: 'zxcvbnm,./', offset: 1.25 },
  ];
  const map: Record<string, KeyCoord> = {};
  rows.forEach((row, y) => {
    for (let x = 0; x < row.keys.length; x++) {
      map[row.keys[x]] = { x: x + row.offset, y };
    }
  });
  return map;
})();

const SHIFTED_KEY_BASE: Record<string, string> = {
  '~': '`',
  '!': '1',
  '@': '2',
  '#': '3',
  '$': '4',
  '%': '5',
  '^': '6',
  '&': '7',
  '*': '8',
  '(': '9',
  ')': '0',
  '_': '-',
  '+': '=',
  '{': '[',
  '}': ']',
  '|': '\\',
  ':': ';',
  '"': "'",
  '<': ',',
  '>': '.',
  '?': '/',
};

function toGridKey(char: string): KeyCoord | null {
  const lower = char.toLowerCase();
  const mapped = SHIFTED_KEY_BASE[lower] ?? lower;
  return QWERTY_COORDS[mapped] ?? null;
}

export function normalizeLeetspeak(input: string): string {
  let out = '';
  for (const ch of input.toLowerCase()) {
    out += LEET_MAP[ch] ?? ch;
  }
  return out;
}

export function analyzeCharset(password: string): CharsetBreakdown {
  let lowercase = 0;
  let uppercase = 0;
  let digits = 0;
  let symbols = 0;
  let unicode = 0;

  for (const ch of password) {
    const code = ch.codePointAt(0) ?? 0;
    if (ch >= 'a' && ch <= 'z') lowercase++;
    else if (ch >= 'A' && ch <= 'Z') uppercase++;
    else if (ch >= '0' && ch <= '9') digits++;
    else if (code <= 127) symbols++;
    else unicode++;
  }

  let poolSize = 0;
  if (lowercase > 0) poolSize += 26;
  if (uppercase > 0) poolSize += 26;
  if (digits > 0) poolSize += 10;
  if (symbols > 0) poolSize += 32;
  if (unicode > 0) poolSize += 128;

  const rawEntropyBits =
    password.length > 0 && poolSize > 0
      ? Number((password.length * Math.log2(poolSize)).toFixed(1))
      : 0;

  return {
    length: password.length,
    lowercase,
    uppercase,
    digits,
    symbols,
    unicode,
    poolSize,
    rawEntropyBits,
  };
}

export interface SpatialWalkMatch {
  fragment: string;
  startIndex: number;
  length: number;
}

export function detectSpatialWalks(password: string): SpatialWalkMatch[] {
  const matches: SpatialWalkMatch[] = [];
  if (password.length < 4) return matches;

  let runStart = 0;
  let runLength = 1;

  for (let i = 1; i < password.length; i++) {
    const prev = toGridKey(password[i - 1]);
    const curr = toGridKey(password[i]);
    if (prev && curr) {
      const dist = Math.hypot(curr.x - prev.x, curr.y - prev.y);
      const isSameKey = dist === 0;
      if (!isSameKey && dist <= 1.5) {
        runLength++;
        continue;
      }
    }

    if (runLength >= 4) {
      matches.push({
        fragment: password.slice(runStart, runStart + runLength),
        startIndex: runStart,
        length: runLength,
      });
    }
    runStart = i;
    runLength = 1;
  }

  if (runLength >= 4) {
    matches.push({
      fragment: password.slice(runStart, runStart + runLength),
      startIndex: runStart,
      length: runLength,
    });
  }

  return matches;
}

export function detectSequentialRuns(password: string): string[] {
  const runs: string[] = [];
  if (password.length < 4) return runs;

  const lower = password.toLowerCase();
  let start = 0;
  let dir = 0;

  const flush = (end: number) => {
    const len = end - start;
    if (len >= 4) {
      runs.push(password.slice(start, end));
    }
  };

  for (let i = 1; i < lower.length; i++) {
    const a = lower.charCodeAt(i - 1);
    const b = lower.charCodeAt(i);
    let diff = b - a;
    const isDigitPair = a >= 48 && a <= 57 && b >= 48 && b <= 57;
    const isAlphaPair = a >= 97 && a <= 122 && b >= 97 && b <= 122;
    if (isDigitPair && a === 57 && b === 48) diff = 1;
    if (isDigitPair && a === 48 && b === 57) diff = -1;
    const isAlnumPair = (isDigitPair || isAlphaPair) && (diff === 1 || diff === -1);

    if (isAlnumPair) {
      if (dir === 0 || dir === diff) {
        dir = diff;
        continue;
      }
      flush(i);
      start = i - 1;
      dir = diff;
    } else {
      flush(i);
      start = i;
      dir = 0;
    }
  }
  flush(lower.length);

  return runs;
}

function detectRepetitions(password: string): string[] {
  const found: string[] = [];
  const regex = /(.)\1{2,}/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(password)) !== null) {
    found.push(match[0]);
  }
  return found;
}

function findDictionaryHits(normalized: string): {
  exactCommon: boolean;
  words: string[];
  names: string[];
  reversedHit: string | null;
} {
  const alphaOnly = normalized.replace(/[^a-z]/g, '');
  const exactCommon =
    COMMON_PASSWORDS.has(normalized) ||
    COMMON_PASSWORDS.has(normalized.replace(/\s+/g, ''));

  const words = new Set<string>();
  const names = new Set<string>();

  for (const w of COMMON_WORDS) {
    if (w.length >= 4 && normalized.includes(w)) {
      words.add(w);
    }
  }

  for (const n of COMMON_NAMES) {
    if (n.length >= 4 && normalized.includes(n)) {
      names.add(n);
    }
  }

  const reversed = alphaOnly.split('').reverse().join('');
  let reversedHit: string | null = null;
  if (reversed.length >= 4) {
    if (COMMON_PASSWORDS.has(reversed)) {
      reversedHit = reversed;
    } else {
      for (const w of COMMON_WORDS) {
        if (w.length >= 5 && reversed.includes(w) && !normalized.includes(w)) {
          reversedHit = w;
          break;
        }
      }
    }
  }

  return {
    exactCommon,
    words: Array.from(words).slice(0, 4),
    names: Array.from(names).slice(0, 3),
    reversedHit,
  };
}

export interface ContextHit {
  field: 'firstName' | 'birthYear' | 'cityOrAlias';
  value: string;
  matchedText: string;
  mutationType: 'direct' | 'reversed' | 'year-suffix' | 'leet-normalized';
}

export function detectContextMutations(
  password: string,
  normalizedLeet: string,
  context: UserContextInput
): ContextHit[] {
  const hits: ContextHit[] = [];
  if (!password) return hits;
  const lower = password.toLowerCase();
  const reversedLower = lower.split('').reverse().join('');
  const reversedNorm = normalizedLeet.split('').reverse().join('');

  const inspectToken = (
    rawToken: string,
    field: 'firstName' | 'birthYear' | 'cityOrAlias',
    minLen: number
  ) => {
    const token = rawToken.trim().toLowerCase();
    if (token.length < minLen) return;
    const normToken = normalizeLeetspeak(token);

    if (lower.includes(token)) {
      hits.push({
        field,
        value: rawToken.trim(),
        matchedText: token,
        mutationType: 'direct',
      });
    } else if (normalizedLeet.includes(normToken)) {
      hits.push({
        field,
        value: rawToken.trim(),
        matchedText: normToken,
        mutationType: 'leet-normalized',
      });
    } else if (reversedLower.includes(token) || reversedNorm.includes(normToken)) {
      hits.push({
        field,
        value: rawToken.trim(),
        matchedText: token.split('').reverse().join(''),
        mutationType: 'reversed',
      });
    } else if (field === 'birthYear' && token.length === 4) {
      const shortYear = token.slice(2);
      if (lower.includes(shortYear)) {
        hits.push({
          field,
          value: `${rawToken.trim()} (${shortYear})`,
          matchedText: shortYear,
          mutationType: 'year-suffix',
        });
      }
    }
  };

  inspectToken(context.firstName, 'firstName', 2);
  inspectToken(context.birthYear, 'birthYear', 2);
  inspectToken(context.cityOrAlias, 'cityOrAlias', 2);

  return hits;
}

export function formatCrackDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds > 3.1536e15) {
    return '> 100M years';
  }
  if (seconds < 0.001) return '< 1 ms';
  if (seconds < 1) return `${Math.round(seconds * 1000)} ms`;
  if (seconds < 60) return `${seconds.toFixed(1)} sec`;
  const minutes = seconds / 60;
  if (minutes < 60) return `${minutes.toFixed(1)} min`;
  const hours = minutes / 60;
  if (hours < 24) return `${hours.toFixed(1)} hrs`;
  const days = hours / 24;
  if (days < 365) return `${days.toFixed(1)} days`;
  const years = days / 365.25;
  if (years < 1000) return `${years.toFixed(1)} yrs`;
  if (years < 1_000_000) return `${(years / 1000).toFixed(1)}k yrs`;
  if (years < 1_000_000_000) return `${(years / 1_000_000).toFixed(1)}M yrs`;
  return '> 1B yrs';
}

function resistanceFromSeconds(seconds: number): KdfCrackRow['resistanceLabel'] {
  if (seconds < 60) return 'Instant';
  if (seconds < 3600) return 'Minutes';
  if (seconds < 86400 * 30) return 'Hours/Days';
  if (seconds < 86400 * 365 * 100) return 'Months/Years';
  return 'Centuries+';
}

export function buildKdfMatrix(effectiveEntropyBits: number): KdfCrackRow[] {
  const avgGuesses = Math.pow(2, Math.max(0, effectiveEntropyBits - 1));
  const profiles: Array<{
    id: KdfCrackRow['id'];
    algorithm: string;
    hardwareProfile: string;
    guessesPerSecond: number;
  }> = [
    {
      id: 'fast-hash',
      algorithm: 'MD5 / SHA-1',
      hardwareProfile: '8x RTX 4090 Rig',
      guessesPerSecond: 1.5e11,
    },
    {
      id: 'ntlm-sha256',
      algorithm: 'SHA-256 / NTLM',
      hardwareProfile: '8x RTX 4090 Rig',
      guessesPerSecond: 4.0e10,
    },
    {
      id: 'bcrypt-10',
      algorithm: 'bcrypt (cost=10)',
      hardwareProfile: '8x RTX 4090 Rig',
      guessesPerSecond: 1.5e5,
    },
    {
      id: 'argon2id',
      algorithm: 'Argon2id (64MiB, t=3)',
      hardwareProfile: 'Dedicated GPU Cluster',
      guessesPerSecond: 800,
    },
  ];

  return profiles.map((p) => {
    const estimatedSeconds = effectiveEntropyBits <= 0 ? 0 : avgGuesses / p.guessesPerSecond;
    return {
      ...p,
      estimatedSeconds,
      formattedTime: effectiveEntropyBits <= 0 ? '—' : formatCrackDuration(estimatedSeconds),
      resistanceLabel: resistanceFromSeconds(estimatedSeconds),
    };
  });
}

function deterministicSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function pickCorpusWord(seed: number, offset: number): string {
  const idx = (seed + offset * 2654435761) >>> 0;
  return PASSPHRASE_CORPUS[idx % PASSPHRASE_CORPUS.length];
}

function extractRootToken(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9]/g, '');
  if (cleaned.length >= 4) return cleaned.slice(0, 10);
  return 'VaultCore';
}

function mixCase(word: string): string {
  let out = '';
  for (let i = 0; i < word.length; i++) {
    const ch = word[i];
    out += i === 0 || i === Math.floor(word.length / 2) ? ch.toUpperCase() : ch.toLowerCase();
  }
  return out;
}

export function generateHardenerSuggestions(
  password: string,
  score: StrengthScore
): HardenerSuggestion[] {
  if (!password || score >= 3) return [];

  const seed = deterministicSeed(`${password}::cypher-v1`);
  const delimiters = ['.', '-', '_', ':', '#'];
  const d1 = delimiters[seed % delimiters.length];
  const d2 = delimiters[(seed + 2) % delimiters.length];
  const numTag = String(100 + (seed % 899));
  const twoChar = String(10 + (seed % 89));

  const root = mixCase(extractRootToken(password));
  const mid = Math.max(2, Math.floor(root.length / 2));
  const tier1Suffix = pickCorpusWord(seed, 1).slice(0, 4);
  const tier1Candidate = `${root.slice(0, mid)}${d1}${twoChar}${d2}${root.slice(mid)}${d1}${mixCase(tier1Suffix)}!`;

  const w1 = pickCorpusWord(seed, 2);
  const w2 = pickCorpusWord(seed, 5);
  const w3 = pickCorpusWord(seed, 9);
  const w4 = pickCorpusWord(seed, 14);
  const tier2Candidate = `${w1}${d1}${w2}${d1}${w3}${d1}${w4}${d2}${numTag}`;

  const anchor = mixCase(pickCorpusWord(seed, 19));
  const tier3Tail = numTag;
  const tier3Display = `${anchor}${d2}[DOMAIN-TAG]${d1}${tier3Tail}${d2}${root.slice(0, 3)}!`;
  const tier3Testable = `${anchor}${d2}BANK${d1}${tier3Tail}${d2}${root.slice(0, 3)}!`;

  return [
    {
      tier: '01',
      id: 'interleave',
      title: 'Break Up the Word',
      subtitle: 'Keeps your word familiar while splitting it with symbols',
      candidate: tier1Candidate,
      rationale:
        'Splitting a word in the middle with symbols and mixed letters stops simple word-guessing programs from recognizing it.',
      estimatedBits: Math.round(analyzeCharset(tier1Candidate).rawEntropyBits * 0.88),
      testableValue: tier1Candidate,
    },
    {
      tier: '02',
      id: 'passphrase',
      title: '4-Word Passphrase',
      subtitle: 'Four random words joined together—easy to type, hard to guess',
      candidate: tier2Candidate,
      rationale:
        'Length beats tricky symbols: four unrelated words with dashes are far safer against fast cracking computers.',
      estimatedBits: Math.round(analyzeCharset(tier2Candidate).rawEntropyBits * 0.82),
      testableValue: tier2Candidate,
    },
    {
      tier: '03',
      id: 'site-template',
      title: 'Site-Specific Pattern',
      subtitle: 'Adds a short tag per website so one leak stays contained',
      candidate: tier3Display,
      rationale:
        'Swap [DOMAIN-TAG] with 3–5 letters for each website (like BANK or MAIL) so every account gets a unique password.',
      estimatedBits: Math.round(analyzeCharset(tier3Testable).rawEntropyBits * 0.86),
      testableValue: tier3Testable,
    },
  ];
}

function scoreFromEntropy(bits: number, length: number): {
  score: StrengthScore;
  label: StrengthLabel;
} {
  if (length === 0) return { score: 0, label: 'Empty' };
  if (bits < 28) return { score: 0, label: 'Critical' };
  if (bits < 45) return { score: 1, label: 'Weak' };
  if (bits < 62) return { score: 2, label: 'Fair' };
  if (bits < 84) return { score: 3, label: 'Strong' };
  return { score: 4, label: 'Fortified' };
}

export function evaluatePassword(
  password: string,
  context: UserContextInput
): AuditResult {
  const startMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const charset = analyzeCharset(password);

  if (!password) {
    return {
      passwordLength: 0,
      score: 0,
      strengthLabel: 'Empty',
      rawEntropyBits: 0,
      effectiveEntropyBits: 0,
      penaltyBits: 0,
      normalizedLeet: '',
      charset,
      kdfMatrix: buildKdfMatrix(0),
      diagnostics: [],
      hardenerSuggestions: [],
      analyzedAtMs: Date.now(),
      computeDurationMs: 0,
    };
  }

  const normalizedLeet = normalizeLeetspeak(password);
  const diagnostics: AuditDiagnostic[] = [];
  let penaltyBits = 0;

  if (password.length < 10) {
    const pen = Math.max(8, (10 - password.length) * 3.5);
    penaltyBits += pen;
    diagnostics.push({
      id: 'len-short',
      category: 'length',
      severity: password.length < 8 ? 'critical' : 'warning',
      code: 'LEN_DEFICIT',
      label: `Too short (${password.length} characters)`,
      detail: 'Passwords under 14 characters are much easier for fast computers to guess. Aim for 14 or more.',
      penaltyBits: Number(pen.toFixed(1)),
    });
  } else if (password.length >= 14) {
    diagnostics.push({
      id: 'len-strong',
      category: 'length',
      severity: 'pass',
      code: 'LEN_EXP',
      label: `Great length (${password.length} characters)`,
      detail: 'Meets the 14+ character sweet spot where guessing becomes dramatically harder.',
      penaltyBits: 0,
    });
  }

  const leetChanged = normalizedLeet !== password.toLowerCase();
  const dictHits = findDictionaryHits(normalizedLeet);

  if (dictHits.exactCommon) {
    const pen = Math.min(charset.rawEntropyBits * 0.85, 58);
    penaltyBits += pen;
    diagnostics.push({
      id: 'dict-common',
      category: 'dictionary',
      severity: 'critical',
      code: 'DICT_EXACT',
      label: 'Very common password',
      detail: 'Hackers try this password almost immediately because millions of people use it.',
      penaltyBits: Number(pen.toFixed(1)),
      matchedFragment: normalizedLeet,
    });
  } else {
    if (dictHits.words.length > 0) {
      const pen = Math.min(28, dictHits.words.length * 14);
      penaltyBits += pen;
      diagnostics.push({
        id: 'dict-word',
        category: 'dictionary',
        severity: 'warning',
        code: 'DICT_WORD',
        label: `Uses common word: ${dictHits.words.join(', ')}`,
        detail: 'Everyday words are easy for guessing programs to find. Try mixing unrelated words instead.',
        penaltyBits: pen,
        matchedFragment: dictHits.words[0],
      });
    }
    if (dictHits.names.length > 0) {
      const pen = Math.min(24, dictHits.names.length * 14);
      penaltyBits += pen;
      diagnostics.push({
        id: 'dict-name',
        category: 'dictionary',
        severity: 'warning',
        code: 'DICT_NAME',
        label: `Uses a common name: ${dictHits.names.join(', ')}`,
        detail: 'First and last names are among the first things hackers try when guessing passwords.',
        penaltyBits: pen,
        matchedFragment: dictHits.names[0],
      });
    }
  }

  if (leetChanged && (dictHits.exactCommon || dictHits.words.length > 0 || dictHits.names.length > 0)) {
    const pen = 10;
    penaltyBits += pen;
    diagnostics.push({
      id: 'leet-sub',
      category: 'leetspeak',
      severity: 'warning',
      code: 'LEET_REV',
      label: `Letter swaps undone → "${normalizedLeet}"`,
      detail: 'Swapping letters for symbols (@→a, 3→e, 0→o, $→s) is automatically undone by guessing tools.',
      penaltyBits: pen,
      matchedFragment: normalizedLeet,
    });
  }

  if (dictHits.reversedHit) {
    const pen = 16;
    penaltyBits += pen;
    diagnostics.push({
      id: 'dict-rev',
      category: 'leetspeak',
      severity: 'warning',
      code: 'STR_REV',
      label: `Backwards common word: "${dictHits.reversedHit}"`,
      detail: 'Spelling a common word backwards does not make it much harder for a computer to guess.',
      penaltyBits: pen,
      matchedFragment: dictHits.reversedHit,
    });
  }

  const seqRuns = detectSequentialRuns(password);
  if (seqRuns.length > 0) {
    const totalLen = seqRuns.reduce((sum, r) => sum + r.length, 0);
    const pen = Math.min(28, totalLen * 3.2);
    penaltyBits += pen;
    diagnostics.push({
      id: 'seq-run',
      category: 'sequence',
      severity: 'warning',
      code: 'SEQ_RUN',
      label: `Predictable order: ${seqRuns.join(', ')}`,
      detail: 'Straight runs of letters or numbers like 12345 or abcdef are very easy to guess.',
      penaltyBits: Number(pen.toFixed(1)),
      matchedFragment: seqRuns[0],
    });
  }

  const spatialWalks = detectSpatialWalks(password);
  if (spatialWalks.length > 0) {
    const totalLen = spatialWalks.reduce((sum, w) => sum + w.length, 0);
    const pen = Math.min(34, totalLen * 4.2);
    penaltyBits += pen;
    diagnostics.push({
      id: 'spatial-walk',
      category: 'spatial',
      severity: 'critical',
      code: 'QWERTY_WALK',
      label: `Keyboard pattern: ${spatialWalks.map((w) => w.fragment).join(', ')}`,
      detail: 'Keys sitting right next to each other (like qwerty or asdf) are common habits hackers check first.',
      penaltyBits: Number(pen.toFixed(1)),
      matchedFragment: spatialWalks[0].fragment,
    });
  }

  const reps = detectRepetitions(password);
  if (reps.length > 0) {
    const pen = Math.min(20, reps.length * 9);
    penaltyBits += pen;
    diagnostics.push({
      id: 'rep-chars',
      category: 'repetition',
      severity: 'warning',
      code: 'REPEAT_RUN',
      label: `Repeated characters: ${reps.join(', ')}`,
      detail: 'Repeating the same letter or number adds very little real protection.',
      penaltyBits: pen,
      matchedFragment: reps[0],
    });
  }

  const contextHits = detectContextMutations(password, normalizedLeet, context);
  for (const hit of contextHits) {
    const pen = hit.field === 'birthYear' ? 18 : 22;
    penaltyBits += pen;
    const fieldLabel =
      hit.field === 'firstName'
        ? 'First Name'
        : hit.field === 'birthYear'
          ? 'Birth Year'
          : 'City / Alias';
    diagnostics.push({
      id: `ctx-${hit.field}-${hit.mutationType}`,
      category: 'context',
      severity: 'critical',
      code: 'CTX_PROFILE',
      label: `Contains personal info (${fieldLabel})`,
      detail: `Uses "${hit.value}"—anyone who knows you or checks your social media could guess this.`,
      penaltyBits: pen,
      matchedFragment: hit.matchedText,
    });
  }

  if (/(19\d\d|20[0-3]\d)/.test(password) && contextHits.every((h) => h.field !== 'birthYear')) {
    penaltyBits += 8;
    diagnostics.push({
      id: 'year-pattern',
      category: 'context',
      severity: 'info',
      code: 'YEAR_TOKEN',
      label: 'Contains a calendar year',
      detail: 'Adding a year (like 1998 or 2024) is a very common habit that adds almost no real safety.',
      penaltyBits: 8,
    });
  }

  const classCount = [
    charset.lowercase > 0,
    charset.uppercase > 0,
    charset.digits > 0,
    charset.symbols > 0 || charset.unicode > 0,
  ].filter(Boolean).length;

  if (classCount <= 1 && password.length < 16) {
    penaltyBits += 10;
    diagnostics.push({
      id: 'charset-narrow',
      category: 'charset',
      severity: 'info',
      code: 'CHARSET_LOW',
      label: 'Uses only one type of character',
      detail: 'Making it longer or mixing uppercase, lowercase, numbers, or symbols helps widen the guesses.',
      penaltyBits: 10,
    });
  }

  const rawEffective = Math.max(0, charset.rawEntropyBits - penaltyBits);
  const floorBits = password.length >= 16 && !dictHits.exactCommon ? 18 : 0;
  const effectiveEntropyBits = Number(Math.max(floorBits, rawEffective).toFixed(1));

  const { score, label } = scoreFromEntropy(effectiveEntropyBits, password.length);

  if (diagnostics.every((d) => d.severity === 'pass') && score >= 3) {
    diagnostics.push({
      id: 'audit-clean',
      category: 'charset',
      severity: 'pass',
      code: 'AUDIT_PASS',
      label: 'No obvious weaknesses found',
      detail: 'Avoids common words, easy swaps, keyboard patterns, simple runs, and personal info.',
      penaltyBits: 0,
    });
  }

  const endMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const hardenerSuggestions = generateHardenerSuggestions(password, score);

  return {
    passwordLength: password.length,
    score,
    strengthLabel: label,
    rawEntropyBits: charset.rawEntropyBits,
    effectiveEntropyBits,
    penaltyBits: Number(Math.min(charset.rawEntropyBits, penaltyBits).toFixed(1)),
    normalizedLeet,
    charset,
    kdfMatrix: buildKdfMatrix(effectiveEntropyBits),
    diagnostics,
    hardenerSuggestions,
    analyzedAtMs: Date.now(),
    computeDurationMs: Number(Math.max(0, endMs - startMs).toFixed(2)),
  };
}

async function computeSha1Hex(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const digest = await crypto.subtle.digest('SHA-1', data);
  const bytes = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex.toUpperCase();
}

export async function checkKAnonymityBreach(
  password: string,
  offlineMode: boolean
): Promise<BreachResult> {
  if (!password) {
    return {
      state: 'idle',
      prefix: null,
      suffixChecked: false,
      count: 0,
      message: 'Type a password above to check it against known public data leaks.',
    };
  }

  let hashHex = '';
  try {
    hashHex = await computeSha1Hex(password);
  } catch {
    return {
      state: 'error',
      prefix: null,
      suffixChecked: false,
      count: 0,
      message: 'Web Crypto SHA-1 unavailable in this context.',
    };
  }

  const prefix = hashHex.slice(0, 5);
  const suffix = hashHex.slice(5);

  if (offlineMode) {
    return {
      state: 'offline',
      prefix,
      suffixChecked: false,
      count: 0,
      message: `Offline Mode is on — only a 5-character scrambled code (${prefix}) was made locally. Nothing was sent online.`,
    };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const response = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
      method: 'GET',
      headers: { 'Add-Padding': 'true' },
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      credentials: 'omit',
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!response.ok) {
      return {
        state: 'error',
        prefix,
        suffixChecked: false,
        count: 0,
        message: `Range service returned HTTP ${response.status}. Audit remains 100% local.`,
      };
    }

    const body = await response.text();
    const lines = body.split(/\r?\n/);
    for (const line of lines) {
      const colonIdx = line.indexOf(':');
      if (colonIdx === -1) continue;
      const candidateSuffix = line.slice(0, colonIdx).trim().toUpperCase();
      if (candidateSuffix === suffix) {
        const count = Number.parseInt(line.slice(colonIdx + 1).trim(), 10) || 0;
        if (count > 0) {
          return {
            state: 'compromised',
            prefix,
            suffixChecked: true,
            count,
            message: `Found in past data leaks ${count.toLocaleString()} times (checked privately using only the first 5 code chars: ${prefix}).`,
          };
        }
      }
    }

    return {
      state: 'clean',
      prefix,
      suffixChecked: true,
      count: 0,
      message: `Good news — not found in known leaks (only the first 5 scrambled characters "${prefix}" were sent).`,
    };
  } catch {
    return {
      state: 'offline',
      prefix,
      suffixChecked: false,
      count: 0,
      message: `Could not reach the leak check service — your password stayed completely private on this device.`,
    };
  }
}

const isWorkerScope =
  typeof self !== 'undefined' &&
  typeof (self as unknown as { WorkerGlobalScope?: unknown }).WorkerGlobalScope !== 'undefined' &&
  self instanceof ((self as unknown as { WorkerGlobalScope: new () => unknown }).WorkerGlobalScope);

if (isWorkerScope) {
  self.addEventListener('message', (event: MessageEvent<WorkerInboundMessage>) => {
    const data = event.data;
    if (data.type === 'AUDIT') {
      const result = evaluatePassword(data.password, data.context);
      const response: WorkerOutboundMessage = {
        type: 'AUDIT_RESULT',
        requestId: data.requestId,
        result,
      };
      self.postMessage(response);
    } else if (data.type === 'BREACH_CHECK') {
      void checkKAnonymityBreach(data.password, data.offlineMode).then((result) => {
        const response: WorkerOutboundMessage = {
          type: 'BREACH_RESULT',
          requestId: data.requestId,
          result,
        };
        self.postMessage(response);
      });
    }
  });
}
