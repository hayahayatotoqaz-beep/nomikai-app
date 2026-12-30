import type { CardId } from '../data/cards';
import type { DrinkMode, PromptGenre, PromptIntensity, PromptItem } from '../data/prompts';

export interface PlayerStats {
  destinationsReached: number;
  redLandings: number;
  blueLandings: number;
  yellowLandings: number;
  cardsUsed: number;
  totalSteps: number;
  challengesCleared: number;
  challengesPassed: number;
}

export interface PlayerState {
  id: string;
  name: string;
  colorId: string;
  colorHex: string;
  emoji: string;
  drinkMode: DrinkMode;
  stationId: string;
  points: number;
  cards: CardId[];
  /** 休肝日バリアが発動中か */
  hasBarrier: boolean;
  /** 指名飲みパス権が発動中か */
  hasDelegate: boolean;
  stats: PlayerStats;
}

export interface GameSettings {
  mapId: string;
  totalTurns: number;
  intensity: PromptIntensity;
  enabledGenres: PromptGenre[];
}

export type TurnPhase =
  | 'turn_start'
  | 'stepping'
  | 'choose_branch'
  | 'station_event'
  | 'finished';

export interface StepTransition {
  fromId: string;
  toId: string;
  /** 毎ステップ増分されるキー（アニメーション発火トリガー） */
  stepKey: number;
}

export interface ActiveBanner {
  id: string;
  tone: 'fever' | 'card' | 'goal' | 'comeback';
  title: string;
  subtitle: string;
}

export type StationEventData =
  | {
      kind: 'destination';
      stationId: string;
      stationName: string;
      localDrink: string;
      bonusPoints: number;
      nextDestinationId: string;
      nextDestinationName: string;
      isFever: boolean;
      wasDoubled: boolean;
    }
  | {
      kind: 'blue';
      stationId: string;
      stationName: string;
      localDrink: string;
      bonusPoints: number;
      actionText: string;
      isFever: boolean;
      wasDoubled: boolean;
    }
  | {
      kind: 'red';
      stationId: string;
      stationName: string;
      localDrink: string;
      prompt: PromptItem;
      targetPlayerId: string;
      clearPoints: number;
      passPenalty: number;
      shieldedByBarrier: boolean;
      canDelegate: boolean;
      delegatedFromName?: string;
    }
  | {
      kind: 'yellow_card';
      stationId: string;
      stationName: string;
      drawnCardId: CardId;
      handFull: boolean;
    }
  | {
      kind: 'yellow_event';
      stationId: string;
      stationName: string;
      prompt: PromptItem;
      bonusPoints: number;
    };

export interface GameLogEntry {
  id: string;
  turn: number;
  message: string;
}

export interface GameState {
  settings: GameSettings;
  players: PlayerState[];
  currentTurn: number;
  currentPlayerIndex: number;
  destinationStationId: string;
  phase: TurnPhase;
  /** このターンに振るサイコロ数（通常1、急行2、新幹線3） */
  pendingDiceCount: number;
  /** このターンのポイント2倍カード発動中 */
  doublePointsThisTurn: boolean;
  /** このターンにすでにカードを使ったか */
  cardUsedThisTurn: boolean;
  /** ぴったりカード選択待機中 */
  awaitingExactPick: boolean;
  /** 振ったサイコロの出目一覧 */
  lastDiceRolls: number[];
  /** 残り移動マス数（頭上吹き出し「あと〇マス」表示用） */
  remainingSteps: number;
  /** 直前にいた駅ID（即Uターン防止・進行方向判定用） */
  prevStationId: string | null;
  /** 分岐点で選択可能な隣接駅ID一覧 */
  branchOptions: string[];
  /** 直近の1マス移動アニメーション情報 */
  stepTransition: StepTransition | null;
  /** 止まったマスのイベント情報 */
  activeEvent: StationEventData | null;
  /** カットイン演出用バナー */
  banner: ActiveBanner | null;
  /** 終盤フィーバー突入済みフラグ */
  feverAnnounced: boolean;
  /** 使用済みお題ID履歴（連続被り防止） */
  usedPromptIds: string[];
  /** ゲームログ（最新順） */
  logs: GameLogEntry[];
}

export interface SetupPlayerInput {
  name: string;
  colorId: string;
  colorHex: string;
  emoji: string;
  drinkMode: DrinkMode;
}

export type GameAction =
  | { type: 'DISMISS_BANNER' }
  | { type: 'USE_CARD'; cardIndex: number }
  | { type: 'CANCEL_EXACT_PICK' }
  | { type: 'ROLL_DICE'; forcedRolls?: number[] }
  | { type: 'PICK_EXACT_ROLL'; value: number }
  | { type: 'STEP_FORWARD'; customPrompts?: PromptItem[] }
  | { type: 'CHOOSE_BRANCH'; stationId: string; customPrompts?: PromptItem[] }
  | { type: 'DELEGATE_RED_PROMPT'; targetPlayerId: string }
  | { type: 'RESOLVE_EVENT'; outcome?: 'clear' | 'pass'; replaceCardIndex?: number };
