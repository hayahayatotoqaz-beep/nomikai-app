import { describe, expect, it } from 'vitest';
import { rankPlayers } from '../src/engine/awards';
import { createInitialGameState } from '../src/engine/gameReducer';
import { calculateSplitBill, formatSplitBillShareText } from '../src/engine/splitBill';

describe('Split bill calculator', () => {
  const state = createInitialGameState(
    {
      mapId: 'izakaya-line',
      totalTurns: 6,
      intensity: 'normal',
      enabledGenres: ['classic'],
    },
    [
      { name: 'A', colorId: 'red', colorHex: '#e63946', emoji: '🚂', drinkMode: 'normal' },
      { name: 'B', colorId: 'blue', colorHex: '#1d70b8', emoji: '🚄', drinkMode: 'normal' },
      { name: 'C', colorId: 'green', colorHex: '#1ea870', emoji: '🚃', drinkMode: 'nonalc' },
      { name: 'D', colorId: 'orange', colorHex: '#f76707', emoji: '🚋', drinkMode: 'light' },
    ]
  );

  const players = state.players.map((p, i) => ({ ...p, points: (4 - i) * 300 }));
  const ranked = rankPlayers(players);

  it('always sums to the exact total across presets and rounding units', () => {
    const totals = [12345, 20000, 17800, 33333];
    const units = [1, 100, 500] as const;
    const presets = ['mild', 'normal', 'hard', 'equal'] as const;

    for (const totalAmount of totals) {
      for (const roundingUnit of units) {
        for (const presetId of presets) {
          const result = calculateSplitBill({
            totalAmount,
            rankedPlayers: ranked,
            presetId,
            roundingUnit,
          });
          expect(result.sumCheck).toBe(totalAmount);
          // 1位 <= 最下位
          expect(result.rows[0].amount).toBeLessThanOrEqual(
            result.rows[result.rows.length - 1].amount
          );
        }
      }
    }
  });

  it('gives tied players identical base amounts before remainder adjustment', () => {
    const tiedPlayers = state.players.map((p, i) => ({
      ...p,
      points: i < 2 ? 1000 : 500,
    }));
    const tiedRanked = rankPlayers(tiedPlayers);
    const result = calculateSplitBill({
      totalAmount: 20000,
      rankedPlayers: tiedRanked,
      presetId: 'normal',
      roundingUnit: 100,
    });
    expect(result.rows[0].rank).toBe(1);
    expect(result.rows[1].rank).toBe(1);
    expect(result.rows[0].amount).toBe(result.rows[1].amount);
    expect(result.sumCheck).toBe(20000);
  });

  it('formats LINE-ready share text cleanly', () => {
    const result = calculateSplitBill({
      totalAmount: 16000,
      rankedPlayers: ranked,
      presetId: 'normal',
      roundingUnit: 100,
    });
    const text = formatSplitBillShareText(result);
    expect(text).toContain('合計 16,000円');
    expect(text).toContain('1位');
    expect(text).toContain('4位');
  });
});
