import { describe, expect, it } from 'vitest';
import {
  buildKdfMatrix,
  detectContextMutations,
  detectSequentialRuns,
  detectSpatialWalks,
  evaluatePassword,
  generateHardenerSuggestions,
  normalizeLeetspeak,
} from '../audit.worker';

describe('normalizeLeetspeak', () => {
  it('maps standard leetspeak and symbol substitutions to canonical letters', () => {
    expect(normalizeLeetspeak('P@$$w0rd!')).toBe('passwordi');
    expect(normalizeLeetspeak('S3cur3_7r@ck')).toBe('secure_track');
    expect(normalizeLeetspeak('4dm1n5')).toBe('admins');
  });
});

describe('detectSpatialWalks', () => {
  it('detects horizontal and diagonal QWERTY walks within Euclidean distance <= 1.5', () => {
    const qwertyWalk = detectSpatialWalks('xxqwertyy');
    expect(qwertyWalk.length).toBeGreaterThanOrEqual(1);
    expect(qwertyWalk[0].fragment.toLowerCase()).toContain('qwert');

    const asdfWalk = detectSpatialWalks('__asdfg__');
    expect(asdfWalk.length).toBeGreaterThanOrEqual(1);
    expect(asdfWalk[0].fragment.toLowerCase()).toContain('asdfg');

    const verticalDiag = detectSpatialWalks('1qaz2wsx');
    expect(verticalDiag.length).toBeGreaterThanOrEqual(1);
    expect(verticalDiag[0].length).toBeGreaterThanOrEqual(4);
  });

  it('does not flag well-distributed non-adjacent characters', () => {
    expect(detectSpatialWalks('p9!Mz2@K')).toHaveLength(0);
  });
});

describe('detectSequentialRuns', () => {
  it('detects ascending and descending numeric and alphabetic sequences', () => {
    expect(detectSequentialRuns('abc12345xyz')).toContain('12345');
    expect(detectSequentialRuns('key67890end')).toContain('67890');
    expect(detectSequentialRuns('xabcdefx')).toContain('abcdef');
    expect(detectSequentialRuns('test54321')).toContain('54321');
  });
});

describe('detectContextMutations', () => {
  const ctx = {
    firstName: 'Arjun',
    birthYear: '1998',
    cityOrAlias: 'Mumbai',
  };

  it('flags direct, leetspeak, and year-suffix context leaks', () => {
    const hits = detectContextMutations(
      '4rjun_Mumb@i98',
      normalizeLeetspeak('4rjun_Mumb@i98'),
      ctx
    );
    const fields = hits.map((h) => h.field);
    expect(fields).toContain('firstName');
    expect(fields).toContain('cityOrAlias');
    expect(fields).toContain('birthYear');
  });

  it('flags reversed context tokens', () => {
    const hits = detectContextMutations('nujra!2099', 'nujra!2099', ctx);
    expect(hits.some((h) => h.field === 'firstName' && h.mutationType === 'reversed')).toBe(true);
  });
});

describe('evaluatePassword & SmartHardener', () => {
  const emptyCtx = { firstName: '', birthYear: '', cityOrAlias: '' };

  it('heavily penalizes leetspeak common password and emits diagnostics', () => {
    const res = evaluatePassword('P@ssw0rd', emptyCtx);
    expect(res.score).toBeLessThanOrEqual(1);
    expect(res.penaltyBits).toBeGreaterThan(20);
    expect(res.diagnostics.some((d) => d.code === 'LEET_REV' || d.code === 'DICT_EXACT')).toBe(
      true
    );
    expect(res.hardenerSuggestions).toHaveLength(3);
  });

  it('penalizes spatial keyboard walks and context profiling leaks together', () => {
    const res = evaluatePassword('Arjunqwert1998', {
      firstName: 'Arjun',
      birthYear: '1998',
      cityOrAlias: '',
    });
    expect(res.diagnostics.some((d) => d.code === 'QWERTY_WALK')).toBe(true);
    expect(res.diagnostics.some((d) => d.code === 'CTX_PROFILE')).toBe(true);
    expect(res.score).toBeLessThan(3);
  });

  it('produces all 3 hardener tiers when below Strong and omits them at Strong+', () => {
    const weakSuggestions = generateHardenerSuggestions('shadow123', 1);
    expect(weakSuggestions).toHaveLength(3);
    expect(weakSuggestions.map((s) => s.tier)).toEqual(['01', '02', '03']);
    expect(weakSuggestions[2].candidate).toContain('[DOMAIN-TAG]');

    const strongSuggestions = generateHardenerSuggestions('obsidian.lantern.harbor.vector#814', 4);
    expect(strongSuggestions).toHaveLength(0);
  });

  it('builds a 4-row KDF matrix ordered from fastest to strongest resistance', () => {
    const matrix = buildKdfMatrix(60);
    expect(matrix).toHaveLength(4);
    expect(matrix[0].estimatedSeconds).toBeLessThan(matrix[1].estimatedSeconds);
    expect(matrix[1].estimatedSeconds).toBeLessThan(matrix[2].estimatedSeconds);
    expect(matrix[2].estimatedSeconds).toBeLessThan(matrix[3].estimatedSeconds);
  });

  it('upgrades a weak password into Strong or Fortified via the Tier 02 passphrase suggestion', () => {
    const weak = evaluatePassword('qwerty123', emptyCtx);
    const tier2 = weak.hardenerSuggestions.find((s) => s.tier === '02');
    expect(tier2).toBeDefined();
    const upgraded = evaluatePassword(tier2!.testableValue, emptyCtx);
    expect(upgraded.score).toBeGreaterThanOrEqual(3);
    expect(upgraded.effectiveEntropyBits).toBeGreaterThan(weak.effectiveEntropyBits);
  });
});
