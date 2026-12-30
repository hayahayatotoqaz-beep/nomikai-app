import { SPLIT_BILL_PRESETS, type SplitPresetId } from '../config/gameBalance';
import type { RankedPlayer } from './awards';

export type RoundingUnit = 1 | 100 | 500;

export interface SplitBillRow {
  playerId: string;
  playerName: string;
  emoji: string;
  rank: number;
  points: number;
  /** 均等割りと比べた差額（マイナス＝お得、プラス＝多め） */
  diffFromEqual: number;
  /** 最終支払額（円） */
  amount: number;
  /** 端数調整の対象になったか */
  isRemainderAdjusted: boolean;
}

export interface SplitBillResult {
  totalAmount: number;
  equalShare: number;
  presetId: SplitPresetId;
  roundingUnit: RoundingUnit;
  rows: SplitBillRow[];
  sumCheck: number;
}

/**
 * 最終順位に応じて飲み会のお代を傾斜割り勘計算する。
 * - 同順位のプレイヤーは同じ傾斜ウェイトを受け取る。
 * - 丸め単位（1円 / 100円 / 500円）で丸めたうえで、合計金額が1円もズレないよう最下位（または指定幹事）で端数調整する。
 */
export function calculateSplitBill(params: {
  totalAmount: number;
  rankedPlayers: RankedPlayer[];
  presetId: SplitPresetId;
  roundingUnit: RoundingUnit;
  customSpread?: number;
}): SplitBillResult {
  const { totalAmount, rankedPlayers, presetId, roundingUnit, customSpread } = params;
  const safeTotal = Math.max(0, Math.round(totalAmount));
  const n = rankedPlayers.length;

  if (n === 0) {
    return {
      totalAmount: safeTotal,
      equalShare: 0,
      presetId,
      roundingUnit,
      rows: [],
      sumCheck: 0,
    };
  }

  const preset = SPLIT_BILL_PRESETS.find((p) => p.id === presetId) ?? SPLIT_BILL_PRESETS[1];
  const spread = customSpread !== undefined ? Math.max(0, Math.min(0.4, customSpread)) : preset.spread;
  const equalShare = Math.round(safeTotal / n);

  // 同順位は平均位置を使って公平なウェイトにする
  const rankPositions: Record<number, number[]> = {};
  rankedPlayers.forEach((rp, idx) => {
    if (!rankPositions[rp.rank]) rankPositions[rp.rank] = [];
    rankPositions[rp.rank].push(idx);
  });

  const weights = rankedPlayers.map((rp) => {
    if (n === 1 || spread === 0) return 1;
    const indices = rankPositions[rp.rank];
    const avgIdx = indices.reduce((a, b) => a + b, 0) / indices.length;
    const normalized = (avgIdx / (n - 1)) * 2 - 1; // -1 (1位) .. +1 (最下位)
    return Math.max(0.2, 1 + normalized * spread);
  });

  const weightSum = weights.reduce((a, b) => a + b, 0);

  // 丸め計算（切り捨てベースにして、不足分を下位から順に配分することで必ず 1位 <= 最下位 かつ 合計一致 を保証）
  const rawAmounts = weights.map((w) => (safeTotal * w) / weightSum);
  const rounded = rawAmounts.map((amt) =>
    roundingUnit === 1 ? Math.floor(amt) : Math.floor(amt / roundingUnit) * roundingUnit
  );

  let remainder = safeTotal - rounded.reduce((a, b) => a + b, 0);
  let adjustedIndex = -1;

  if (roundingUnit > 1) {
    let cursor = n - 1;
    while (remainder >= roundingUnit) {
      rounded[cursor] += roundingUnit;
      remainder -= roundingUnit;
      cursor = cursor === 0 ? n - 1 : cursor - 1;
    }
  } else {
    let cursor = n - 1;
    while (remainder > 0) {
      rounded[cursor] += 1;
      remainder -= 1;
      cursor = cursor === 0 ? n - 1 : cursor - 1;
    }
  }

  // roundingUnit未満の細かい端数（例: 45円）は最下位で調整して合計金額を完全一致させる
  if (remainder !== 0) {
    adjustedIndex = n - 1;
    rounded[adjustedIndex] += remainder;
  }

  const rows: SplitBillRow[] = rankedPlayers.map((rp, idx) => ({
    playerId: rp.player.id,
    playerName: rp.player.name,
    emoji: rp.player.emoji,
    rank: rp.rank,
    points: rp.points,
    amount: rounded[idx],
    diffFromEqual: rounded[idx] - equalShare,
    isRemainderAdjusted: idx === adjustedIndex,
  }));

  const sumCheck = rows.reduce((a, r) => a + r.amount, 0);

  return {
    totalAmount: safeTotal,
    equalShare,
    presetId,
    roundingUnit,
    rows,
    sumCheck,
  };
}

/**
 * LINE等のチャットにそのまま貼れるテキスト形式で割り勘結果を整形する
 */
export function formatSplitBillShareText(result: SplitBillResult): string {
  const preset = SPLIT_BILL_PRESETS.find((p) => p.id === result.presetId);
  const lines = [
    `🚃 のみ鉄！最終結果＆お会計（合計 ${result.totalAmount.toLocaleString()}円 / ${preset?.label ?? ''}）`,
    '--------------------',
    ...result.rows.map((row) => {
      const diffSign = row.diffFromEqual > 0 ? `+${row.diffFromEqual.toLocaleString()}` : row.diffFromEqual.toLocaleString();
      return `${row.rank}位 ${row.emoji}${row.playerName}（${row.points.toLocaleString()}pt）: ${row.amount.toLocaleString()}円（均等比 ${diffSign}円）`;
    }),
    '--------------------',
    `合計確認: ${result.sumCheck.toLocaleString()}円`,
  ];
  return lines.join('\n');
}
