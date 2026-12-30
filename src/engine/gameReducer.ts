import { APP_CONFIG, SCORE_BALANCE } from '../config/gameBalance';
import { CARD_DEFINITIONS, drawWeightedCard } from '../data/cards';
import { getMapById, type BoardMap } from '../data/maps';
import {
  BLUE_STATION_EVENTS,
  DEFAULT_PROMPTS,
  type PromptIntensity,
  type PromptItem,
} from '../data/prompts';
import { rankPlayers } from './awards';
import {
  buildStationMap,
  getNextStepOptions,
  pickButtobiStation,
  pickNextDestination,
} from './movement';
import type {
  GameAction,
  GameLogEntry,
  GameSettings,
  GameState,
  PlayerState,
  SetupPlayerInput,
} from './types';

function makeLog(turn: number, message: string): GameLogEntry {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    turn,
    message,
  };
}

export function isFeverTurn(currentTurn: number, totalTurns: number): boolean {
  const remaining = totalTurns - currentTurn + 1;
  return remaining <= SCORE_BALANCE.feverLastTurns;
}

function getPointMultiplier(state: GameState): number {
  const feverMult = isFeverTurn(state.currentTurn, state.settings.totalTurns)
    ? SCORE_BALANCE.feverMultiplier
    : 1;
  const cardMult = state.doublePointsThisTurn ? 2 : 1;
  return feverMult * cardMult;
}

function intensityAllowed(promptIntensity: PromptIntensity, settingIntensity: PromptIntensity): boolean {
  if (settingIntensity === 'hard') return true;
  if (settingIntensity === 'normal') return promptIntensity !== 'hard';
  return promptIntensity === 'soft';
}

function pickPrompt(
  state: GameState,
  customPrompts: PromptItem[] = [],
  forceGenre?: 'everyone',
  rng: () => number = Math.random
): PromptItem {
  const allPrompts = [...DEFAULT_PROMPTS, ...customPrompts].filter((p) => p.enabled !== false);
  const filtered = allPrompts.filter((p) => {
    if (forceGenre) return p.genre === forceGenre;
    return (
      state.settings.enabledGenres.includes(p.genre) &&
      intensityAllowed(p.intensity, state.settings.intensity)
    );
  });

  const pool = filtered.length > 0 ? filtered : allPrompts;
  const unused = pool.filter((p) => !state.usedPromptIds.includes(p.id));
  const candidates = unused.length > 0 ? unused : pool;
  return candidates[Math.floor(rng() * candidates.length)];
}

/**
 * 新規ゲームの初期状態を生成する
 */
export function createInitialGameState(
  settings: GameSettings,
  playerInputs: SetupPlayerInput[],
  rng: () => number = Math.random
): GameState {
  const board = getMapById(settings.mapId);
  const startId = board.startStationId;
  const firstDestination = pickNextDestination(board, [startId], rng);
  const destStation = board.stations.find((s) => s.id === firstDestination);

  const players: PlayerState[] = playerInputs.map((input, idx) => ({
    id: `p-${idx + 1}`,
    name: input.name.trim() || `プレイヤー${idx + 1}`,
    colorId: input.colorId,
    colorHex: input.colorHex,
    emoji: input.emoji,
    drinkMode: input.drinkMode,
    stationId: startId,
    points: SCORE_BALANCE.initialPoints,
    cards: ['express'],
    hasBarrier: false,
    hasDelegate: false,
    stats: {
      destinationsReached: 0,
      redLandings: 0,
      blueLandings: 0,
      yellowLandings: 0,
      cardsUsed: 0,
      totalSteps: 0,
      challengesCleared: 0,
      challengesPassed: 0,
    },
  }));

  const feverNow = isFeverTurn(1, settings.totalTurns);

  return {
    settings,
    players,
    currentTurn: 1,
    currentPlayerIndex: 0,
    destinationStationId: firstDestination,
    phase: 'turn_start',
    pendingDiceCount: 1,
    doublePointsThisTurn: false,
    cardUsedThisTurn: false,
    awaitingExactPick: false,
    lastDiceRolls: [],
    remainingSteps: 0,
    prevStationId: null,
    branchOptions: [],
    stepTransition: null,
    activeEvent: null,
    banner: {
      id: 'start-banner',
      tone: 'goal',
      title: `最初の目的地は「${destStation?.name ?? ''}」！`,
      subtitle: '一番乗りで大量ポイント＆みんなで乾杯しよう！',
    },
    feverAnnounced: feverNow,
    usedPromptIds: [],
    logs: [
      makeLog(
        1,
        `出発進行！最初の目的地は「${destStation?.name ?? ''}」（${destStation?.localDrink ?? ''}）`
      ),
    ],
  };
}

function advanceTurn(state: GameState): GameState {
  const nextPlayerIndex = (state.currentPlayerIndex + 1) % state.players.length;
  const wrapped = nextPlayerIndex === 0;
  const nextTurn = wrapped ? state.currentTurn + 1 : state.currentTurn;

  if (nextTurn > state.settings.totalTurns) {
    return {
      ...state,
      phase: 'finished',
      activeEvent: null,
      remainingSteps: 0,
      prevStationId: null,
      branchOptions: [],
      stepTransition: null,
      lastDiceRolls: [],
      pendingDiceCount: 1,
      doublePointsThisTurn: false,
      cardUsedThisTurn: false,
      awaitingExactPick: false,
      banner: {
        id: 'finish-banner',
        tone: 'goal',
        title: '全ターン終了！結果発表へ！',
        subtitle: 'シークレット特別賞で大逆転のチャンス！？',
      },
      logs: [makeLog(state.currentTurn, '全ターン終了！いよいよ結果発表＆特別賞タイム！'), ...state.logs].slice(0, 40),
    };
  }

  const enteringFever = !state.feverAnnounced && isFeverTurn(nextTurn, state.settings.totalTurns);

  return {
    ...state,
    currentTurn: nextTurn,
    currentPlayerIndex: nextPlayerIndex,
    phase: 'turn_start',
    activeEvent: null,
    remainingSteps: 0,
    prevStationId: null,
    branchOptions: [],
    stepTransition: null,
    lastDiceRolls: [],
    pendingDiceCount: 1,
    doublePointsThisTurn: false,
    cardUsedThisTurn: false,
    awaitingExactPick: false,
    feverAnnounced: state.feverAnnounced || enteringFever,
    banner: enteringFever
      ? {
          id: `fever-${nextTurn}`,
          tone: 'fever',
          title: `終盤フィーバー突入！残り${state.settings.totalTurns - nextTurn + 1}ターン！`,
          subtitle: 'ここからの獲得ポイントがすべて2倍！大逆転のラストスパート！',
        }
      : state.banner,
    logs: enteringFever
      ? [makeLog(nextTurn, '🔥 終盤フィーバー突入！全獲得ポイントが2倍！'), ...state.logs].slice(0, 40)
      : state.logs,
  };
}

/**
 * 1マス移動を実行し、残りマスが0なら駅イベント発動、残りがあるなら分岐チェックを行う
 */
function executeSingleStep(
  state: GameState,
  board: BoardMap,
  targetStationId: string,
  customPrompts: PromptItem[] | undefined,
  rng: () => number
): GameState {
  const stationById = buildStationMap(board);
  const currentPlayer = state.players[state.currentPlayerIndex];
  const fromStationId = currentPlayer.stationId;
  const station = stationById.get(targetStationId);
  if (!station) return state;

  const nextRemaining = Math.max(0, state.remainingSteps - 1);
  const nextStepKey = (state.stepTransition?.stepKey ?? 0) + 1;

  let updatedPlayers = state.players.map((p, idx) =>
    idx === state.currentPlayerIndex
      ? {
          ...p,
          stationId: targetStationId,
          stats: { ...p.stats, totalSteps: p.stats.totalSteps + 1 },
        }
      : p
  );

  const transition = {
    fromId: fromStationId,
    toId: targetStationId,
    stepKey: nextStepKey,
  };

  // まだ移動マスが残っている場合：分岐点なら一時停止、一本道なら stepping 継続
  if (nextRemaining > 0) {
    const nextOptions = getNextStepOptions(board, targetStationId, fromStationId);
    const isBranch = nextOptions.length > 1;
    return {
      ...state,
      players: updatedPlayers,
      remainingSteps: nextRemaining,
      prevStationId: fromStationId,
      stepTransition: transition,
      phase: isBranch ? 'choose_branch' : 'stepping',
      branchOptions: isBranch ? nextOptions : [],
    };
  }

  // 残り0マス → 着地イベントを解決！
  const mult = getPointMultiplier(state);
  const fever = isFeverTurn(state.currentTurn, state.settings.totalTurns);

  // 1. 目的地到着チェック（最優先！）
  if (targetStationId === state.destinationStationId) {
    const bonus = SCORE_BALANCE.destinationBonus * mult;
    const nextDestId = pickNextDestination(board, [targetStationId], rng);
    const nextDest = stationById.get(nextDestId);

    updatedPlayers = updatedPlayers.map((p, idx) =>
      idx === state.currentPlayerIndex
        ? {
            ...p,
            points: p.points + bonus,
            stats: {
              ...p.stats,
              destinationsReached: p.stats.destinationsReached + 1,
            },
          }
        : p
    );

    return {
      ...state,
      players: updatedPlayers,
      destinationStationId: nextDestId,
      remainingSteps: 0,
      prevStationId: fromStationId,
      branchOptions: [],
      stepTransition: transition,
      phase: 'station_event',
      activeEvent: {
        kind: 'destination',
        stationId: station.id,
        stationName: station.name,
        localDrink: station.localDrink,
        bonusPoints: bonus,
        nextDestinationId: nextDestId,
        nextDestinationName: nextDest?.name ?? '',
        isFever: fever,
        wasDoubled: state.doublePointsThisTurn,
      },
      logs: [
        makeLog(
          state.currentTurn,
          `🎉 ${currentPlayer.name}が目的地「${station.name}」に一番乗り！+${bonus}pt！次の目的地は「${nextDest?.name ?? ''}」`
        ),
        ...state.logs,
      ].slice(0, 40),
    };
  }

  // 2. 青マス / スタートマス（プラス駅）
  if (station.type === 'blue' || station.type === 'start') {
    const bonus = SCORE_BALANCE.blueStationBonus * mult;
    const actionText = BLUE_STATION_EVENTS[Math.floor(rng() * BLUE_STATION_EVENTS.length)];

    updatedPlayers = updatedPlayers.map((p, idx) =>
      idx === state.currentPlayerIndex
        ? {
            ...p,
            points: p.points + bonus,
            stats: { ...p.stats, blueLandings: p.stats.blueLandings + 1 },
          }
        : p
    );

    return {
      ...state,
      players: updatedPlayers,
      remainingSteps: 0,
      prevStationId: fromStationId,
      branchOptions: [],
      stepTransition: transition,
      phase: 'station_event',
      activeEvent: {
        kind: 'blue',
        stationId: station.id,
        stationName: station.name,
        localDrink: station.localDrink,
        bonusPoints: bonus,
        actionText,
        isFever: fever,
        wasDoubled: state.doublePointsThisTurn,
      },
      logs: [
        makeLog(
          state.currentTurn,
          `💙 ${currentPlayer.name}が青マス「${station.name}」で +${bonus}pt 獲得！`
        ),
        ...state.logs,
      ].slice(0, 40),
    };
  }

  // 3. 赤マス（飲み＆お題駅）
  if (station.type === 'red') {
    const prompt = pickPrompt(state, customPrompts, undefined, rng);
    const clearPoints = SCORE_BALANCE.redChallengeClearBonus * mult;
    const mover = updatedPlayers[state.currentPlayerIndex];
    const shieldedByBarrier = mover.hasBarrier;

    updatedPlayers = updatedPlayers.map((p, idx) =>
      idx === state.currentPlayerIndex
        ? {
            ...p,
            hasBarrier: false,
            stats: { ...p.stats, redLandings: p.stats.redLandings + 1 },
          }
        : p
    );

    return {
      ...state,
      players: updatedPlayers,
      remainingSteps: 0,
      prevStationId: fromStationId,
      branchOptions: [],
      stepTransition: transition,
      phase: 'station_event',
      usedPromptIds: [...state.usedPromptIds, prompt.id].slice(-30),
      activeEvent: {
        kind: 'red',
        stationId: station.id,
        stationName: station.name,
        localDrink: station.localDrink,
        prompt,
        targetPlayerId: mover.id,
        clearPoints,
        passPenalty: SCORE_BALANCE.redChallengePassPenalty,
        shieldedByBarrier,
        canDelegate: !shieldedByBarrier && mover.hasDelegate && state.players.length > 1,
      },
      logs: [
        makeLog(
          state.currentTurn,
          `❤️ ${currentPlayer.name}が赤マス「${station.name}」（${station.localDrink}）に停車！`
        ),
        ...state.logs,
      ].slice(0, 40),
    };
  }

  // 4. 黄マス（カード駅 or 全員ミニイベント）
  const ranked = rankPlayers(updatedPlayers);
  const myRankIdx = Math.max(
    0,
    ranked.findIndex((r) => r.player.id === currentPlayer.id)
  );

  updatedPlayers = updatedPlayers.map((p, idx) =>
    idx === state.currentPlayerIndex
      ? {
          ...p,
          stats: { ...p.stats, yellowLandings: p.stats.yellowLandings + 1 },
        }
      : p
  );

  const triggerEveryoneEvent =
    state.settings.enabledGenres.includes('everyone') && rng() < 0.22;

  if (triggerEveryoneEvent) {
    const prompt = pickPrompt(state, customPrompts, 'everyone', rng);
    const bonus = SCORE_BALANCE.yellowMiniEventBonus * mult;
    return {
      ...state,
      players: updatedPlayers,
      remainingSteps: 0,
      prevStationId: fromStationId,
      branchOptions: [],
      stepTransition: transition,
      phase: 'station_event',
      usedPromptIds: [...state.usedPromptIds, prompt.id].slice(-30),
      activeEvent: {
        kind: 'yellow_event',
        stationId: station.id,
        stationName: station.name,
        prompt,
        bonusPoints: bonus,
      },
      logs: [
        makeLog(
          state.currentTurn,
          `💛 ${currentPlayer.name}が黄マス「${station.name}」で全員イベントを発動！`
        ),
        ...state.logs,
      ].slice(0, 40),
    };
  }

  const drawnCard = drawWeightedCard(myRankIdx, updatedPlayers.length, rng);
  const handFull = updatedPlayers[state.currentPlayerIndex].cards.length >= APP_CONFIG.maxHandSize;

  return {
    ...state,
    players: updatedPlayers,
    remainingSteps: 0,
    prevStationId: fromStationId,
    branchOptions: [],
    stepTransition: transition,
    phase: 'station_event',
    activeEvent: {
      kind: 'yellow_card',
      stationId: station.id,
      stationName: station.name,
      drawnCardId: drawnCard.id,
      handFull,
    },
    logs: [
      makeLog(
        state.currentTurn,
        `🃏 ${currentPlayer.name}が黄マス「${station.name}」で「${drawnCard.name}」を引いた！`
      ),
      ...state.logs,
    ].slice(0, 40),
  };
}

/**
 * 純粋関数ゲームリデューサー（UI非依存）
 */
export function gameReducer(
  state: GameState,
  action: GameAction,
  rng: () => number = Math.random
): GameState {
  const board = getMapById(state.settings.mapId);
  const stationById = buildStationMap(board);
  const currentPlayer = state.players[state.currentPlayerIndex];

  switch (action.type) {
    case 'DISMISS_BANNER':
      return { ...state, banner: null };

    case 'CANCEL_EXACT_PICK':
      return { ...state, awaitingExactPick: false };

    case 'USE_CARD': {
      if (state.phase !== 'turn_start' || state.cardUsedThisTurn) return state;
      const cardId = currentPlayer.cards[action.cardIndex];
      if (!cardId) return state;
      const cardDef = CARD_DEFINITIONS[cardId];

      if (cardId === 'exact') {
        return { ...state, awaitingExactPick: true };
      }

      const consumeCard = (players: PlayerState[]): PlayerState[] =>
        players.map((p, idx) =>
          idx === state.currentPlayerIndex
            ? {
                ...p,
                cards: p.cards.filter((_, ci) => ci !== action.cardIndex),
                stats: { ...p.stats, cardsUsed: p.stats.cardsUsed + 1 },
              }
            : p
        );

      let nextPlayers = consumeCard(state.players);
      let nextDiceCount = state.pendingDiceCount;
      let nextDouble = state.doublePointsThisTurn;
      let bannerTitle = `${cardDef.emoji} ${cardDef.name}発動！`;
      let bannerSub = cardDef.description;
      const bannerTone: 'card' | 'comeback' = cardDef.category === 'comeback' ? 'comeback' : 'card';
      let logText = `${currentPlayer.name}が「${cardDef.name}」を使用！`;

      if (cardId === 'express') {
        nextDiceCount = 2;
      } else if (cardId === 'shinkansen') {
        nextDiceCount = 3;
      } else if (cardId === 'double_pt') {
        nextDouble = true;
      } else if (cardId === 'barrier') {
        nextPlayers = nextPlayers.map((p, idx) =>
          idx === state.currentPlayerIndex ? { ...p, hasBarrier: true } : p
        );
      } else if (cardId === 'delegate') {
        nextPlayers = nextPlayers.map((p, idx) =>
          idx === state.currentPlayerIndex ? { ...p, hasDelegate: true } : p
        );
      } else if (cardId === 'buttobi') {
        const warpStationId = pickButtobiStation(
          board,
          currentPlayer.stationId,
          state.destinationStationId,
          rng
        );
        const warpStation = stationById.get(warpStationId);
        nextPlayers = nextPlayers.map((p, idx) =>
          idx === state.currentPlayerIndex ? { ...p, stationId: warpStationId } : p
        );
        bannerTitle = `🚀 ぶっとびワープ！`;
        bannerSub = `「${warpStation?.name ?? ''}」へ一気にワープ！このままサイコロを振ろう！`;
        logText = `${currentPlayer.name}がぶっとびカードで「${warpStation?.name ?? ''}」へワープ！`;
      } else if (cardId === 'steal') {
        const ranked = rankPlayers(nextPlayers);
        const target = ranked.find((r) => r.player.id !== currentPlayer.id);
        if (target) {
          const stealAmount = Math.min(
            target.player.points,
            Math.max(
              SCORE_BALANCE.stealMinPoints,
              Math.round((target.player.points * SCORE_BALANCE.stealRate) / 10) * 10
            )
          );
          nextPlayers = nextPlayers.map((p) => {
            if (p.id === target.player.id) {
              return { ...p, points: Math.max(SCORE_BALANCE.minPointsFloor, p.points - stealAmount) };
            }
            if (p.id === currentPlayer.id) {
              return { ...p, points: p.points + stealAmount };
            }
            return p;
          });
          bannerTitle = `🦊 スリの乾杯！${stealAmount}pt強奪！`;
          bannerSub = `${target.player.name}から ${stealAmount}pt を奪って自分の資産にした！`;
          logText = `${currentPlayer.name}がスリの乾杯カードで${target.player.name}から${stealAmount}pt強奪！`;
        }
      } else if (cardId === 'swap') {
        const higherPlayers = nextPlayers.filter(
          (p) => p.id !== currentPlayer.id && p.points > currentPlayer.points
        );
        if (higherPlayers.length > 0) {
          const victim = higherPlayers[Math.floor(rng() * higherPlayers.length)];
          const myPt = currentPlayer.points;
          const victimPt = victim.points;
          nextPlayers = nextPlayers.map((p) => {
            if (p.id === currentPlayer.id) return { ...p, points: victimPt };
            if (p.id === victim.id) return { ...p, points: myPt };
            return p;
          });
          bannerTitle = `⚡ 大下剋上！！資産スワップ！`;
          bannerSub = `${currentPlayer.name}（${myPt}pt）と ${victim.name}（${victimPt}pt）のポイントが丸ごと入れ替わった！`;
          logText = `⚡ ${currentPlayer.name}が下剋上カードで${victim.name}とポイントを交換！`;
        } else {
          nextPlayers = nextPlayers.map((p, idx) =>
            idx === state.currentPlayerIndex ? { ...p, points: p.points + 200 } : p
          );
          bannerTitle = `⚡ 王者の余裕！+200pt！`;
          bannerSub = `すでにトップだったため、下剋上カードを200ptボーナスに変換！`;
          logText = `${currentPlayer.name}が下剋上カードを王者ボーナス200ptに変換！`;
        }
      }

      return {
        ...state,
        players: nextPlayers,
        pendingDiceCount: nextDiceCount,
        doublePointsThisTurn: nextDouble,
        cardUsedThisTurn: true,
        banner: {
          id: `card-${Date.now()}`,
          tone: bannerTone,
          title: bannerTitle,
          subtitle: bannerSub,
        },
        logs: [makeLog(state.currentTurn, logText), ...state.logs].slice(0, 40),
      };
    }

    case 'PICK_EXACT_ROLL': {
      if (state.phase !== 'turn_start' || !state.awaitingExactPick) return state;
      const clamped = Math.max(1, Math.min(6, Math.round(action.value)));
      const exactCardIndex = currentPlayer.cards.indexOf('exact');
      if (exactCardIndex === -1) return { ...state, awaitingExactPick: false };

      const nextPlayers = state.players.map((p, idx) =>
        idx === state.currentPlayerIndex
          ? {
              ...p,
              cards: p.cards.filter((_, ci) => ci !== exactCardIndex),
              stats: { ...p.stats, cardsUsed: p.stats.cardsUsed + 1 },
            }
          : p
      );

      const initialOptions = getNextStepOptions(board, currentPlayer.stationId, null);
      const isBranch = initialOptions.length > 1;

      return {
        ...state,
        players: nextPlayers,
        cardUsedThisTurn: true,
        awaitingExactPick: false,
        phase: isBranch ? 'choose_branch' : 'stepping',
        lastDiceRolls: [clamped],
        remainingSteps: clamped,
        prevStationId: null,
        branchOptions: isBranch ? initialOptions : [],
        stepTransition: null,
        banner: null,
        logs: [
          makeLog(state.currentTurn, `${currentPlayer.name}がぴったりカードで「${clamped}」を指定！`),
          ...state.logs,
        ].slice(0, 40),
      };
    }

    case 'ROLL_DICE': {
      if (state.phase !== 'turn_start') return state;
      const rolls =
        action.forcedRolls && action.forcedRolls.length > 0
          ? action.forcedRolls
          : Array.from({ length: state.pendingDiceCount }, () => Math.floor(rng() * 6) + 1);
      const totalSteps = rolls.reduce((a, b) => a + b, 0);
      const initialOptions = getNextStepOptions(board, currentPlayer.stationId, null);
      const isBranch = initialOptions.length > 1;

      return {
        ...state,
        phase: isBranch ? 'choose_branch' : 'stepping',
        awaitingExactPick: false,
        lastDiceRolls: rolls,
        remainingSteps: totalSteps,
        prevStationId: null,
        branchOptions: isBranch ? initialOptions : [],
        stepTransition: null,
        banner: null,
      };
    }

    case 'STEP_FORWARD': {
      if (state.phase !== 'stepping' || state.remainingSteps <= 0) return state;
      const options = getNextStepOptions(board, currentPlayer.stationId, state.prevStationId);
      if (options.length === 0) return state;
      if (options.length > 1) {
        return {
          ...state,
          phase: 'choose_branch',
          branchOptions: options,
        };
      }
      return executeSingleStep(state, board, options[0], action.customPrompts, rng);
    }

    case 'CHOOSE_BRANCH': {
      if (state.phase !== 'choose_branch' || state.remainingSteps <= 0) return state;
      if (!state.branchOptions.includes(action.stationId)) return state;
      return executeSingleStep(state, board, action.stationId, action.customPrompts, rng);
    }

    case 'DELEGATE_RED_PROMPT': {
      if (state.phase !== 'station_event' || state.activeEvent?.kind !== 'red') return state;
      if (!state.activeEvent.canDelegate) return state;
      const target = state.players.find((p) => p.id === action.targetPlayerId);
      if (!target || target.id === currentPlayer.id) return state;

      const nextPlayers = state.players.map((p, idx) =>
        idx === state.currentPlayerIndex ? { ...p, hasDelegate: false } : p
      );

      return {
        ...state,
        players: nextPlayers,
        activeEvent: {
          ...state.activeEvent,
          targetPlayerId: target.id,
          canDelegate: false,
          delegatedFromName: currentPlayer.name,
        },
        logs: [
          makeLog(
            state.currentTurn,
            `👉 ${currentPlayer.name}が指名飲みカード発動！お題を${target.name}へパス！`
          ),
          ...state.logs,
        ].slice(0, 40),
      };
    }

    case 'RESOLVE_EVENT': {
      if (state.phase !== 'station_event' || !state.activeEvent) return state;
      const ev = state.activeEvent;
      let nextPlayers = [...state.players];
      const extraLogs: GameLogEntry[] = [];

      if (ev.kind === 'red') {
        if (ev.shieldedByBarrier || action.outcome !== 'pass') {
          nextPlayers = nextPlayers.map((p, idx) =>
            idx === state.currentPlayerIndex
              ? {
                  ...p,
                  points: p.points + ev.clearPoints,
                  stats: {
                    ...p.stats,
                    challengesCleared: p.stats.challengesCleared + 1,
                  },
                }
              : p
          );
          extraLogs.push(
            makeLog(
              state.currentTurn,
              ev.shieldedByBarrier
                ? `🛡️ ${currentPlayer.name}が休肝日バリアでお題を安全クリア！+${ev.clearPoints}pt`
                : `✨ お題クリア！${currentPlayer.name}が +${ev.clearPoints}pt 獲得！`
            )
          );
        } else {
          nextPlayers = nextPlayers.map((p, idx) =>
            idx === state.currentPlayerIndex
              ? {
                  ...p,
                  points: Math.max(SCORE_BALANCE.minPointsFloor, p.points + ev.passPenalty),
                  stats: {
                    ...p.stats,
                    challengesPassed: p.stats.challengesPassed + 1,
                  },
                }
              : p
          );
          extraLogs.push(
            makeLog(
              state.currentTurn,
              `🍵 ${currentPlayer.name}はお題を安全パス（${ev.passPenalty}pt）`
            )
          );
        }
      } else if (ev.kind === 'yellow_event') {
        nextPlayers = nextPlayers.map((p, idx) =>
          idx === state.currentPlayerIndex ? { ...p, points: p.points + ev.bonusPoints } : p
        );
      } else if (ev.kind === 'yellow_card') {
        nextPlayers = nextPlayers.map((p, idx) => {
          if (idx !== state.currentPlayerIndex) return p;
          if (!ev.handFull) {
            return { ...p, cards: [...p.cards, ev.drawnCardId] };
          }
          if (
            action.replaceCardIndex !== undefined &&
            action.replaceCardIndex >= 0 &&
            action.replaceCardIndex < p.cards.length
          ) {
            const copy = [...p.cards];
            copy[action.replaceCardIndex] = ev.drawnCardId;
            return { ...p, cards: copy };
          }
          return p;
        });
      }

      return advanceTurn({
        ...state,
        players: nextPlayers,
        logs: [...extraLogs, ...state.logs].slice(0, 40),
      });
    }

    default:
      return state;
  }
}
