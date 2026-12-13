const WORD_LIST = [
  'obsidian', 'lantern', 'harbor', 'vector', 'quartz', 'timber', 'cipher', 'meadow',
  'beacon', 'cobalt', 'summit', 'cedar', 'anchor', 'prism', 'meridian', 'horizon',
  'granite', 'sparrow', 'canvas', 'fossil', 'ripple', 'orbit', 'plume', 'verdict',
  'glacier', 'thistle', 'tundra', 'cinder', 'ledger', 'socket', 'compass', 'marble',
  'kernel', 'shingle', 'monolith', 'paradox', 'saffron', 'pebble', 'lattice', 'draft',
  'falcon', 'hearth', 'ivory', 'jigsaw', 'mantle', 'narrow', 'quarry', 'redwood',
  'static', 'turbine', 'velvet', 'walnut', 'zenith', 'archive', 'bridge', 'canyon',
  'delta', 'ember', 'frost', 'grove', 'haven', 'island', 'jungle', 'kindle',
  'linen', 'mirror', 'north', 'opal', 'pilot', 'river', 'silver', 'trail',
];

const LOWER = 'abcdefghijkmnopqrstuvwxyz';
const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const DIGITS = '23456789';
const SYMBOLS = '!@#$%^&*()-_=+[]{}';

function randomInt(max: number): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] % max;
}

export function generatePassphrase(): string {
  const words: string[] = [];
  const used = new Set<number>();
  while (words.length < 4) {
    const idx = randomInt(WORD_LIST.length);
    if (used.has(idx)) continue;
    used.add(idx);
    words.push(WORD_LIST[idx]);
  }
  const suffix = 10 + randomInt(90);
  return `${words.join('-')}-${suffix}`;
}

export function generateRandomPassword(length: number): string {
  const clamped = Math.max(12, Math.min(32, Math.round(length)));
  const all = LOWER + UPPER + DIGITS + SYMBOLS;

  // Guarantee at least one character from each class
  const chars = [
    LOWER[randomInt(LOWER.length)],
    UPPER[randomInt(UPPER.length)],
    DIGITS[randomInt(DIGITS.length)],
    SYMBOLS[randomInt(SYMBOLS.length)],
  ];

  while (chars.length < clamped) {
    chars.push(all[randomInt(all.length)]);
  }

  // Fisher-Yates shuffle using CSPRNG
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  return chars.join('');
}
