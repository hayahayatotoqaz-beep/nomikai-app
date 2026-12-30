export type CardCategory = 'move' | 'defense' | 'comeback';

export type CardId =
  | 'express'
  | 'shinkansen'
  | 'buttobi'
  | 'exact'
  | 'barrier'
  | 'delegate'
  | 'steal'
  | 'swap'
  | 'double_pt';

export interface CardDefinition {
  id: CardId;
  name: string;
  shortName: string;
  category: CardCategory;
  emoji: string;
  description: string;
  /** 通常時の出現重み */
  baseWeight: number;
  /** 順位が低いほど加算される出現重み（下位救済補正） */
  underdogBoost: number;
  /** 使用タイミング：ターン開始時に使えるか */
  usableOnTurnStart: boolean;
}

export const CARD_DEFINITIONS: Record<CardId, CardDefinition> = {
  express: {
    id: 'express',
    name: '急行カード',
    shortName: '急行',
    category: 'move',
    emoji: '🚆',
    description: 'このターン、サイコロを2個振って一気に進める！',
    baseWeight: 18,
    underdogBoost: 4,
    usableOnTurnStart: true,
  },
  shinkansen: {
    id: 'shinkansen',
    name: '新幹線カード',
    shortName: '新幹線',
    category: 'move',
    emoji: '🚅',
    description: 'このターン、サイコロを3個振って爆速移動！',
    baseWeight: 8,
    underdogBoost: 10,
    usableOnTurnStart: true,
  },
  buttobi: {
    id: 'buttobi',
    name: 'ぶっとびカード',
    shortName: 'ぶっとび',
    category: 'move',
    emoji: '🚀',
    description: '目的地の近く（またはランダム駅）へ一気にワープしてサイコロを振る！',
    baseWeight: 10,
    underdogBoost: 12,
    usableOnTurnStart: true,
  },
  exact: {
    id: 'exact',
    name: 'ぴったりカード',
    shortName: 'ぴったり',
    category: 'move',
    emoji: '🎯',
    description: 'サイコロの目を1〜6の中から好きな数字に指定して進める！',
    baseWeight: 12,
    underdogBoost: 6,
    usableOnTurnStart: true,
  },
  barrier: {
    id: 'barrier',
    name: '休肝日バリア',
    shortName: 'バリア',
    category: 'defense',
    emoji: '🛡️',
    description: '次に止まる赤マスの飲み・お題をノーリスク回避！（クリアptはそのままGET）',
    baseWeight: 15,
    underdogBoost: 3,
    usableOnTurnStart: true,
  },
  delegate: {
    id: 'delegate',
    name: '指名飲みカード',
    shortName: '指名飲み',
    category: 'defense',
    emoji: '👉',
    description: '次に自分が受ける飲み・お題を、他の好きなプレイヤーにパスできる！',
    baseWeight: 13,
    underdogBoost: 4,
    usableOnTurnStart: true,
  },
  steal: {
    id: 'steal',
    name: 'スリの乾杯カード',
    shortName: '強奪',
    category: 'comeback',
    emoji: '🦊',
    description: '現在の1位から総資産の20%を強奪して自分のものにする大逆転カード！',
    baseWeight: 5,
    underdogBoost: 16,
    usableOnTurnStart: true,
  },
  swap: {
    id: 'swap',
    name: '下剋上カード',
    shortName: '下剋上',
    category: 'comeback',
    emoji: '⚡',
    description: '自分より上位のランダムな相手と、総資産を丸ごと入れ替える超レア切り札！',
    baseWeight: 2,
    underdogBoost: 14,
    usableOnTurnStart: true,
  },
  double_pt: {
    id: 'double_pt',
    name: '倍返し乾杯カード',
    shortName: 'pt2倍',
    category: 'comeback',
    emoji: '✨',
    description: 'このターン中に獲得するポイントがすべて2倍になる！（終盤フィーバーと重複で4倍！）',
    baseWeight: 11,
    underdogBoost: 9,
    usableOnTurnStart: true,
  },
};

export const ALL_CARDS: CardDefinition[] = Object.values(CARD_DEFINITIONS);

/**
 * 下位プレイヤーほど強力な逆転カードを引きやすくする重み付き抽選
 * @param rankIndex 0 = 1位, totalPlayers - 1 = 最下位
 */
export function drawWeightedCard(
  rankIndex: number,
  totalPlayers: number,
  rng: () => number = Math.random
): CardDefinition {
  const underdogFactor = totalPlayers <= 1 ? 0 : rankIndex / (totalPlayers - 1);
  const weighted = ALL_CARDS.map((card) => {
    // 1位が「強奪」「下剋上」を引いても無意味になりやすいので、1位のときは下位専用カードの重みを抑える
    const leaderPenalty =
      rankIndex === 0 && (card.id === 'steal' || card.id === 'swap') ? 0.1 : 1;
    const weight = (card.baseWeight + card.underdogBoost * underdogFactor) * leaderPenalty;
    return { card, weight: Math.max(weight, 0.5) };
  });

  const totalWeight = weighted.reduce((acc, item) => acc + item.weight, 0);
  let roll = rng() * totalWeight;
  for (const item of weighted) {
    roll -= item.weight;
    if (roll <= 0) {
      return item.card;
    }
  }
  return weighted[weighted.length - 1].card;
}
