import { Flag, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { RailwayBoard } from '../components/board/RailwayBoard';
import { TurnControlPanel } from '../components/hud/TurnControlPanel';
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

export function GamePage({
  state,
  customPrompts,
  onDispatch,
  onFinishEarly,
}: GamePageProps) {
  const [isRollingAnim, setIsRollingAnim] = useState(false);
  const [previewDice, setPreviewDice] = useState<number[]>([1]);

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

  // バナーの自動フェード（4.5秒後に閉じる・手動でも閉じられる）
  useEffect(() => {
    if (!state.banner) return;
    const timer = window.setTimeout(() => {
      onDispatch({ type: 'DISMISS_BANNER' });
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [state.banner, onDispatch]);

  const handleRollDice = () => {
    if (isRollingAnim || state.phase !== 'turn_start') return;
    setIsRollingAnim(true);
    sound.playDiceRoll();

    const count = state.pendingDiceCount;
    let ticks = 0;
    const interval = window.setInterval(() => {
      ticks += 1;
      setPreviewDice(
        Array.from({ length: count }, () => Math.floor(Math.random() * 6) + 1)
      );
      if (ticks >= 7) {
        window.clearInterval(interval);
        setIsRollingAnim(false);
        onDispatch({ type: 'ROLL_DICE' });
      }
    }, 65);
  };

  const handleUseCard = (cardIndex: number) => {
    sound.playCard();
    onDispatch({ type: 'USE_CARD', cardIndex });
  };

  const handleSelectStation = (stationId: string) => {
    sound.playStep();
    const isGoal = stationId === state.destinationStationId;
    const st = board.stations.find((s) => s.id === stationId);
    if (isGoal) {
      sound.playFanfare();
    } else if (st?.type === 'blue' || st?.type === 'start') {
      sound.playBlue();
    } else if (st?.type === 'red') {
      sound.playRed();
    } else {
      sound.playCard();
    }
    onDispatch({ type: 'MOVE_TO_STATION', stationId, customPrompts });
  };

  return (
    <main className="page-container">
      {/* 視覚的にはコンパクトなH1（スクリーンリーダー・SEO向け） */}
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
            <div className="display-heading" style={{ fontSize: '1.1rem' }}>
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
          reachablePaths={state.reachablePaths}
          onSelectStation={handleSelectStation}
          currentTurn={state.currentTurn}
          totalTurns={state.settings.totalTurns}
          isFever={fever}
        />

        <TurnControlPanel
          state={state}
          board={board}
          distancesToGoal={distancesToGoal}
          isRollingAnim={isRollingAnim}
          previewDice={previewDice}
          onRollDice={handleRollDice}
          onUseCard={handleUseCard}
          onPickExact={(value) => {
            sound.playStep();
            onDispatch({ type: 'PICK_EXACT_ROLL', value });
          }}
          onCancelExact={() => onDispatch({ type: 'CANCEL_EXACT_PICK' })}
          onSelectStation={handleSelectStation}
        />
      </div>

      {/* 停車駅イベントモーダル */}
      {state.phase === 'station_event' && state.activeEvent && (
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
