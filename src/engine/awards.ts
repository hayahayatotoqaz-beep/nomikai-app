import { AWARD_BONUSES } from '../config/gameBalance';
import type { PlayerState } from './types';

export interface RankedPlayer {
  player: PlayerState;
  rank: number; // 1-indexed (同点は同順位)
  points: number;
}

export interface SecretAwardResult {
  id: string;
  title: string;
  emoji: string;
  description: string;
  winnerIds: string[];
  bonusPoints: number;
  metricLabel: string;
}

/**
 * プレイヤー一覧をポイント降順でランキング化（同点時は同順位）
 */
export function rankPlayers(players: PlayerState[], extraPoints: Record<string, number> = {}): RankedPlayer[] {
  const withTotals = players.map((player) => ({
    player,
    points: player.points + (extraPoints[player.id] ?? 0),
  }));

  withTotals.sort((a, b) => b.points - a.points);

  const ranked: RankedPlayer[] = [];
  for (let i = 0; i < withTotals.length; i++) {
    const prev = ranked[i - 1];
    const rank = prev && prev.points === withTotals[i].points ? prev.rank : i + 1;
    ranked.push({
      player: withTotals[i].player,
      points: withTotals[i].points,
      rank,
    });
  }
  return ranked;
}

interface SecretAwardCandidate {
  id: string;
  title: string;
  emoji: string;
  description: string;
  getValue: (p: PlayerState) => number;
  formatMetric: (val: number) => string;
}

const SECRET_AWARD_POOL: SecretAwardCandidate[] = [
  {
    id: 'red_king',
    title: '波乱万丈・赤マス王',
    emoji: '🔥',
    description: 'もっとも多くの赤マス（お題＆飲み駅）に挑んだ勇者！',
    getValue: (p) => p.stats.redLandings,
    formatMetric: (v) => `赤マス ${v}回`,
  },
  {
    id: 'card_master',
    title: 'カード策士賞',
    emoji: '🃏',
    description: 'カードを巧みに使いこなして展開を動かした戦術家！',
    getValue: (p) => p.stats.cardsUsed,
    formatMetric: (v) => `カード使用 ${v}回`,
  },
  {
    id: 'goal_hunter',
    title: '目的地ハンター賞',
    emoji: '🏆',
    description: '目的地への到着回数がトップの鉄道王！',
    getValue: (p) => p.stats.destinationsReached,
    formatMetric: (v) => `目的地到着 ${v}回`,
  },
  {
    id: 'distance_king',
    title: '爆走トラベラー賞',
    emoji: '🚄',
    description: 'もっとも長い距離を走り抜けた健脚プレイヤー！',
    getValue: (p) => p.stats.totalSteps,
    formatMetric: (v) => `総移動 ${v}マス`,
  },
  {
    id: 'challenge_star',
    title: 'お題クリアマスター賞',
    emoji: '🌟',
    description: 'もっとも多くの難題をクリアして場を沸かせたスター！',
    getValue: (p) => p.stats.challengesCleared,
    formatMetric: (v) => `お題クリア ${v}回`,
  },
];

/**
 * 投票結果 + ゲーム統計から3つの特別賞（ベスト盛り上げ賞 + シークレット特別賞2つ）を算出する
 */
export function computeSecretAwards(
  players: PlayerState[],
  mvpVotes: Record<string, string>, // voterPlayerId -> votedPlayerId
  rng: () => number = Math.random
): SecretAwardResult[] {
  const awards: SecretAwardResult[] = [];

  // 1. ベスト盛り上げ賞（全員の投票）
  const voteCounts: Record<string, number> = {};
  for (const p of players) {
    voteCounts[p.id] = 0;
  }
  for (const targetId of Object.values(mvpVotes)) {
    if (voteCounts[targetId] !== undefined) {
      voteCounts[targetId] += 1;
    }
  }
  const maxVotes = Math.max(0, ...Object.values(voteCounts));
  if (maxVotes > 0) {
    const mvpWinners = players.filter((p) => voteCounts[p.id] === maxVotes).map((p) => p.id);
    awards.push({
      id: 'best_mvp',
      title: 'ベスト盛り上げ賞',
      emoji: '🎤',
      description: 'みんなの投票で選ばれた「今夜のMVP」！',
      winnerIds: mvpWinners,
      bonusPoints: AWARD_BONUSES.bestMvp,
      metricLabel: `得票数 ${maxVotes}票`,
    });
  }

  // 2. シークレット特別賞を2つ選出（0回のみの賞は除外し、バリエーションが出るようにシャッフル）
  const eligible = SECRET_AWARD_POOL.map((cand) => {
    const values = players.map((p) => ({ id: p.id, val: cand.getValue(p) }));
    const maxVal = Math.max(0, ...values.map((v) => v.val));
    const winnerIds = values.filter((v) => v.val === maxVal).map((v) => v.id);
    return { cand, maxVal, winnerIds };
  }).filter((item) => item.maxVal > 0 && item.winnerIds.length < players.length);

  // 全員同率ばかりになった場合でも総移動距離などで最低2つ出せるようにフォールバック
  const fallbackEligible = SECRET_AWARD_POOL.map((cand) => {
    const values = players.map((p) => ({ id: p.id, val: cand.getValue(p) }));
    const maxVal = Math.max(0, ...values.map((v) => v.val));
    const winnerIds = values.filter((v) => v.val === maxVal).map((v) => v.id);
    return { cand, maxVal, winnerIds };
  }).filter((item) => item.maxVal > 0);

  const source = eligible.length >= 2 ? [...eligible] : [...fallbackEligible];

  // シャッフル
  for (let i = source.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [source[i], source[j]] = [source[j], source[i]];
  }

  const picked = source.slice(0, 2);
  for (const item of picked) {
    awards.push({
      id: item.cand.id,
      title: item.cand.title,
      emoji: item.cand.emoji,
      description: item.cand.description,
      winnerIds: item.winnerIds,
      bonusPoints: AWARD_BONUSES.secretAward,
      metricLabel: item.cand.formatMetric(item.maxVal),
    });
  }

  return awards;
}

/**
 * 選択した特別賞リストの合計加算ポイントをプレイヤーIDごとに集計
 */
export function aggregateAwardBonuses(awards: SecretAwardResult[]): Record<string, number> {
  const bonuses: Record<string, number> = {};
  for (const award of awards) {
    for (const winnerId of award.winnerIds) {
      bonuses[winnerId] = (bonuses[winnerId] ?? 0) + award.bonusPoints;
    }
  }
  return bonuses;
}
