import { Flag, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { RailwayBoard } from '../components/board/RailwayBoard';
import { TurnControlPanel, type DiceAnimPhase } from '../components/hud/TurnControlPanel';
import { StationEventModal } from '../components/modals/StationEventModal';
import { getMapById } from '../data/maps';
import type { PromptItem } from '../data/prompts';
import { rankPlayers } from '../engine/awards';
import { isFeverTurn } from '../engine/gameReducer';
import { computeDistancesFrom } from '../engine/movement';
import type { GameAction, GameState } from '../engine/types';
import { sound } from '../utils/sound';

interface GamePageProps {
  state: GameState;
  customPrompts: PromptItem[];
  onDispatch: (action: GameAction) => void;
  onFinishEarly: () => void;
}

const DICE_SPIN_MS = 800;
const DICE_IMPACT_MS = 520;
const STEP_HOP_MS = 300;
const EVENT_OPEN_DELAY_MS = 160;

export function GamePage({
  state,
  customPrompts,
  onDispatch,
  onFinishEarly,
}: GamePageProps) {
  const [diceAnimPhase, setDiceAnimPhase] = useState<DiceAnimPhase>('idle');
  const [previewDice, setPreviewDice] = useState<number[]>([1]);
  const [isHopping, setIsHopping] = useState(false);
  const [eventModalReady, setEventModalReady] = useState(false);

  const lastAnimatedStepKey = useRef<number>(state.stepTransition?.stepKey ?? 0);
  const timersRef = useRef<number[]>([]);

  const clearScheduledTimers = () => {
    timersRef.current.forEach((id) => {
      window.clearTimeout(id);
      window.clearInterval(id);
    });
    timersRef.current = [];
  };

  useEffect(() => clearScheduledTimers, []);

  const board = useMemo(() => getMapById(state.settings.mapId), [state.settings.mapId]);
  const distancesToGoal = useMemo(
    () => computeDistancesFrom(board, state.destinationStationId),
    [board, state.destinationStationId]
  );

  const ranked = useMemo(() => rankPlayers(state.players), [state.players]);
  const rankMap = useMemo(
    () => new Map(ranked.map((r) => [r.player.id, r.rank])),
    [ranked]
  );

  const currentPlayer = state.players[state.currentPlayerIndex];
  const fever = isFeverTurn(state.currentTurn, state.settings.totalTurns);

  // バナーの自動クローズ
  useEffect(() => {
    if (!state.banner) return;
    const timer = window.setTimeout(() => {
      onDispatch({ type: 'DISMISS_BANNER' });
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [state.banner, onDispatch]);

  // 1マス移動が発生したら 300ms の「ポン！」ホップ演出＋ステップ効果音を発火
  useEffect(() => {
    const key = state.stepTransition?.stepKey ?? 0;
    if (key > 0 && key !== lastAnimatedStepKey.current) {
      lastAnimatedStepKey.current = key;
      setIsHopping(true);
      sound.playStep();
      const t = window.setTimeout(() => {
        setIsHopping(false);
      }, STEP_HOP_MS);
      return () => window.clearTimeout(t);
    }
  }, [state.stepTransition?.stepKey]);

  // 一本道（phase === 'stepping'）のときはホップ着地ごとに 0.3秒テンポで自動で次の1マスへ進む
  useEffect(() => {
    if (state.phase !== 'stepping' || isHopping || diceAnimPhase !== 'idle') return;
    const delay = state.stepTransition ? 55 : 220;
    const t = window.setTimeout(() => {
      onDispatch({ type: 'STEP_FORWARD', customPrompts });
    }, delay);
    return () => window.clearTimeout(t);
  }, [state.phase, state.remainingSteps, state.stepTransition, isHopping, diceAnimPhase, customPrompts, onDispatch]);

  // 最後のホップが着地してから少し間を置いて駅イベントモーダル＆到着効果音を鳴らす
  useEffect(() => {
    if (state.phase !== 'station_event' || !state.activeEvent) {
      setEventModalReady(false);
      return;
    }
    if (isHopping) {
      setEventModalReady(false);
      return;
    }
    const t = window.setTimeout(() => {
      const ev = state.activeEvent;
      if (ev?.kind === 'destination') {
        sound.playFanfare();
      } else if (ev?.kind === 'blue') {
        sound.playBlue();
      } else if (ev?.kind === 'red') {
        sound.playRed();
      } else if (ev) {
        sound.playCard();
      }
      setEventModalReady(true);
    }, EVENT_OPEN_DELAY_MS);
    return () => window.clearTimeout(t);
  }, [state.phase, state.activeEvent, isHopping]);

  // 1. サイコロを0.8秒勢いよく回転・シャッフル →「ドン！」と大きく弾んで止まってから移動開始
  const handleRollDice = () => {
    if (diceAnimPhase !== 'idle' || state.phase !== 'turn_start') return;
    clearScheduledTimers();

    const count = state.pendingDiceCount;
    const finalRolls = Array.from({ length: count }, () => Math.floor(Math.random() * 6) + 1);

    setDiceAnimPhase('rolling');
    setPreviewDice(Array.from({ length: count }, () => Math.floor(Math.random() * 6) + 1));
    sound.playDiceTick();

    let tickCount = 0;
    const intervalId = window.setInterval(() => {
      tickCount += 1;
      setPreviewDice(Array.from({ length: count }, () => Math.floor(Math.random() * 6) + 1));
      if (tickCount % 2 === 0) {
        sound.playDiceTick();
      }
    }, 62);
    timersRef.current.push(intervalId);

    const stopTimerId = window.setTimeout(() => {
      window.clearInterval(intervalId);
      setPreviewDice(finalRolls);
      setDiceAnimPhase('impact');
      sound.playDiceStop();

      const startMoveTimerId = window.setTimeout(() => {
        setDiceAnimPhase('idle');
        onDispatch({ type: 'ROLL_DICE', forcedRolls: finalRolls });
      }, DICE_IMPACT_MS);
      timersRef.current.push(startMoveTimerId);
    }, DICE_SPIN_MS);
    timersRef.current.push(stopTimerId);
  };

  // ぴったりカードも「ドン！」と弾んでから1マスずつ移動開始
  const handlePickExact = (value: number) => {
    if (diceAnimPhase !== 'idle' || state.phase !== 'turn_start') return;
    clearScheduledTimers();
    setPreviewDice([value]);
    setDiceAnimPhase('impact');
    sound.playDiceStop();

    const t = window.setTimeout(() => {
      setDiceAnimPhase('idle');
      onDispatch({ type: 'PICK_EXACT_ROLL', value });
    }, 440);
    timersRef.current.push(t);
  };

  const handleUseCard = (cardIndex: number) => {
    sound.playCard();
    onDispatch({ type: 'USE_CARD', cardIndex });
  };

  const handleChooseBranch = (stationId: string) => {
    if (isHopping || state.phase !== 'choose_branch') return;
    onDispatch({ type: 'CHOOSE_BRANCH', stationId, customPrompts });
  };

  // カメラの追従ズームを発動するタイミング（サイコロ着地インパクト〜移動中〜分岐選択中〜着地ホップ中）
  const cameraZoomActive =
    diceAnimPhase === 'impact' ||
    state.phase === 'stepping' ||
    state.phase === 'choose_branch' ||
    isHopping;

  return (
    <main className="page-container">
      <h1
        style={{
          position: 'absolute',
          width: 1,
          height: 1,
          overflow: 'hidden',
          clip: 'rect(0, 0, 0, 0)',
          whiteSpace: 'nowrap',
        }}
      >
        のみ鉄！ゲームプレイ画面
      </h1>

      {/* カットインバナー */}
      {state.banner && (
        <div
          className={`cutin-banner cutin-${state.banner.tone}`}
          role="status"
          aria-live="polite"
        >
          <div>
            <div className="page-heading" style={{ fontSize: '1.08rem' }}>
              {state.banner.title}
            </div>
            <div style={{ fontSize: '0.84rem', fontWeight: 700, marginTop: 2 }}>
              {state.banner.subtitle}
            </div>
          </div>
          <button
            type="button"
            className="icon-btn"
            style={{ background: 'rgba(255,255,255,0.22)', color: 'inherit', borderColor: 'currentColor' }}
            onClick={() => onDispatch({ type: 'DISMISS_BANNER' })}
            aria-label="お知らせを閉じる"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* 現在の順位スコアボード */}
      <div className="scoreboard-strip" aria-label="現在の順位">
        {state.players.map((p, idx) => {
          const isTurn = idx === state.currentPlayerIndex;
          const rank = rankMap.get(p.id) ?? 1;
          return (
            <div
              key={p.id}
              className={`score-pill ${isTurn ? 'score-pill-active' : ''}`}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                <span style={{ fontWeight: 900, fontSize: '0.82rem' }}>{rank}位</span>
                <span style={{ fontSize: '1.15rem' }}>{p.emoji}</span>
                <span
                  style={{
                    fontWeight: 900,
                    fontSize: '0.88rem',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {p.name}
                </span>
              </div>
              <div style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                <div style={{ fontWeight: 900, fontSize: '0.94rem' }}>
                  {p.points.toLocaleString()}pt
                </div>
                <div style={{ fontSize: '0.7rem', opacity: 0.78 }}>
                  札{p.cards.length}枚
                </div>
              </div>
            </div>
          );
        })}

        <button
          id="btn-finish-early"
          type="button"
          className="btn btn-sm"
          style={{ alignSelf: 'center' }}
          onClick={onFinishEarly}
          title="飲み会のお時間になったらここから結果発表・割り勘へ進めます"
        >
          <Flag size={14} />
          結果発表へ
        </button>
      </div>

      {/* メイン2カラム（スマホでは縦並び） */}
      <div className="game-layout">
        <RailwayBoard
          board={board}
          players={state.players}
          currentPlayerId={currentPlayer.id}
          destinationStationId={state.destinationStationId}
          distancesToGoal={distancesToGoal}
          phase={state.phase}
          remainingSteps={state.remainingSteps}
          branchOptions={state.branchOptions}
          stepTransition={state.stepTransition}
          isHopping={isHopping}
          cameraZoomActive={cameraZoomActive}
          onChooseBranch={handleChooseBranch}
          currentTurn={state.currentTurn}
          totalTurns={state.settings.totalTurns}
          isFever={fever}
        />

        <TurnControlPanel
          state={state}
          board={board}
          distancesToGoal={distancesToGoal}
          diceAnimPhase={diceAnimPhase}
          previewDice={previewDice}
          isHopping={isHopping}
          onRollDice={handleRollDice}
          onUseCard={handleUseCard}
          onPickExact={handlePickExact}
          onCancelExact={() => onDispatch({ type: 'CANCEL_EXACT_PICK' })}
          onChooseBranch={handleChooseBranch}
        />
      </div>

      {/* 停車駅イベントモーダル（最後のホップ着地後に表示） */}
      {state.phase === 'station_event' && state.activeEvent && eventModalReady && (
        <StationEventModal
          event={state.activeEvent}
          currentPlayer={currentPlayer}
          players={state.players}
          onDelegate={(targetPlayerId) =>
            onDispatch({ type: 'DELEGATE_RED_PROMPT', targetPlayerId })
          }
          onResolve={(outcome, replaceCardIndex) =>
            onDispatch({ type: 'RESOLVE_EVENT', outcome, replaceCardIndex })
          }
        />
      )}
    </main>
  );
}
