import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  calculateProbability,
  calculateTrend,
  getCollegeTier,
  getCutoffForCategory,
  getProbabilityCategory,
  getRankTier,
} from '../src/utils/dataProcessor.js';

describe('KCET Compass dataProcessor', () => {
  it('parses valid cutoffs and safely returns null on missing or invalid entries', () => {
    assert.equal(getCutoffForCategory({ cutoffs: { GM: '4250' } }, 'GM'), 4250);
    assert.equal(getCutoffForCategory({ cutoffs: { GM: 12000 } }, 'GM'), 12000);
    assert.equal(getCutoffForCategory({ cutoffs: { GM: '--' } }, 'GM'), null);
    assert.equal(getCutoffForCategory({ cutoffs: { GM: 'N/A' } }, 'GM'), null);
    assert.equal(getCutoffForCategory(null, 'GM'), null);
  });

  it('computes monotonic admission probabilities and rejects non-positive inputs', () => {
    const safeProb = calculateProbability(2000, 10000);
    const borderlineProb = calculateProbability(10500, 10000);
    const dreamProb = calculateProbability(25000, 10000);

    assert.equal(safeProb, 98);
    assert.equal(borderlineProb, 65);
    assert.equal(dreamProb, 5);
    assert.ok(safeProb > borderlineProb && borderlineProb > dreamProb);

    assert.equal(calculateProbability(1000, 0), null);
    assert.equal(calculateProbability(-5, 10000), null);
    assert.equal(calculateProbability(1000, null), null);
  });

  it('maps probabilities and tiers to expected labels', () => {
    assert.equal(getProbabilityCategory(85), 'highly-likely');
    assert.equal(getProbabilityCategory(60), 'likely');
    assert.equal(getProbabilityCategory(35), 'possible');
    assert.equal(getProbabilityCategory(10), 'dream');
    assert.equal(getProbabilityCategory(null), 'unknown');

    assert.equal(getCollegeTier(4000).tier, 1);
    assert.equal(getCollegeTier(28000).tier, 2);
    assert.equal(getCollegeTier(95000).tier, 3);
    assert.equal(getRankTier(3000).name, 'Top Tier');
    assert.equal(getRankTier(60000).name, 'Mass Tier');
  });

  it('detects competition trends across years safely', () => {
    const tightening = calculateTrend([
      { year: 2023, cutoffs: { GM: 10000 } },
      { year: 2025, cutoffs: { GM: 7500 } },
    ]);
    assert.equal(tightening.trend, 'increasing');

    const easing = calculateTrend([
      { year: 2023, cutoffs: { GM: 10000 } },
      { year: 2025, cutoffs: { GM: 12500 } },
    ]);
    assert.equal(easing.trend, 'decreasing');

    const single = calculateTrend([{ year: 2025, cutoffs: { GM: 10000 } }]);
    assert.equal(single.trend, 'stable');
  });
});
