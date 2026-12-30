/**
 * のみ鉄！ ゲームバランス・割り勘設定ファイル
 * --------------------------------------------------------------------------
 * アプリ名・ポイント配分・終盤フィーバー倍率・割り勘の傾斜比率などは
 * ここを書き換えるだけでゲーム全体へ反映されます。
 */

export const APP_CONFIG = {
  title: 'のみ鉄！',
  subtitle: 'ほろ酔い大逆転すごろく',
  turnOptions: [6, 10, 15, 20] as const,
  defaultTurns: 10,
  minPlayers: 2,
  maxPlayers: 6,
  maxHandSize: 4,
} as const;

export const SCORE_BALANCE = {
  /** 初期ポイント（乾杯pt） */
  initialPoints: 500,
  /** 目的地に一番乗りしたときの基本ボーナス */
  destinationBonus: 500,
  /** 青マス（プラス駅）の基本獲得ポイント */
  blueStationBonus: 150,
  /** 赤マスのお題を達成したときのポイント（通常・ほろ酔い・ノンアル共通！） */
  redChallengeClearBonus: 120,
  /** 赤マスのお題を安全パスしたときの増減（無理飲み防止のため軽め） */
  redChallengePassPenalty: -50,
  /** 黄マスで全員乾杯ミニイベントを達成したときのポイント */
  yellowMiniEventBonus: 100,
  /** ラスト何ターンを「終盤フィーバー（2倍）」にするか */
  feverLastTurns: 3,
  /** 終盤フィーバー時のポイント倍率 */
  feverMultiplier: 2,
  /** 強奪カードで1位から奪う割合（20%） */
  stealRate: 0.2,
  /** 強奪カードの最低強奪ポイント */
  stealMinPoints: 100,
  /** 最低保証ポイント（マイナスになりすぎない下限） */
  minPointsFloor: 0,
} as const;

export const AWARD_BONUSES = {
  /** みんなの投票で選ぶ「ベスト盛り上げ賞」ボーナス */
  bestMvp: 400,
  /** シークレット特別賞（2枠）のボーナス */
  secretAward: 300,
} as const;

export type SplitPresetId = 'mild' | 'normal' | 'hard' | 'equal';

export interface SplitPreset {
  id: SplitPresetId;
  label: string;
  description: string;
  /**
   * 1位→最下位の傾斜の強さ（0 = 均等、0.15 = 1位が約-15%、最下位が約+15%）
   * 参加人数に合わせて線形に配分されます。
   */
  spread: number;
}

export const SPLIT_BILL_PRESETS: SplitPreset[] = [
  {
    id: 'mild',
    label: 'マイルド',
    description: '1位と最下位の差がゆるやか（±8%）',
    spread: 0.08,
  },
  {
    id: 'normal',
    label: 'ふつう',
    description: 'ほどよく盛り上がる定番傾斜（±15%）',
    spread: 0.15,
  },
  {
    id: 'hard',
    label: 'ガチ傾斜',
    description: '最下位がしっかり多めに払う真剣勝負（±25%）',
    spread: 0.25,
  },
  {
    id: 'equal',
    label: '均等割り',
    description: 'ゲームはエンタメ、お会計は全員同額',
    spread: 0,
  },
];

export const TRAIN_COLORS = [
  { id: 'red', label: 'あか電車', hex: '#e63946', emoji: '🚂' },
  { id: 'blue', label: 'あお電車', hex: '#1d70b8', emoji: '🚄' },
  { id: 'green', label: 'みどり電車', hex: '#1ea870', emoji: '🚃' },
  { id: 'orange', label: 'だいだい電車', hex: '#f76707', emoji: '🚋' },
  { id: 'pink', label: 'もも電車', hex: '#d6336c', emoji: '🚝' },
  { id: 'teal', label: 'あさぎ電車', hex: '#0ca678', emoji: '🚅' },
] as const;
