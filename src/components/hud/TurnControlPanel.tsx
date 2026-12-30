import { ArrowRight, Dices, Sparkles } from 'lucide-react';
import { CARD_DEFINITIONS } from '../../data/cards';
import type { BoardMap } from '../../data/maps';
import { DRINK_MODE_META } from '../../data/prompts';
import type { GameState } from '../../engine/types';

export type DiceAnimPhase = 'idle' | 'rolling' | 'impact';

interface TurnControlPanelProps {
  state: GameState;
  board: BoardMap;
  distancesToGoal: Record<string, number>;
  diceAnimPhase: DiceAnimPhase;
  previewDice: number[];
  isHopping: boolean;
  onRollDice: () => void;
  onUseCard: (cardIndex: number) => void;
  onPickExact: (val: number) => void;
  onCancelExact: () => void;
  onChooseBranch: (stationId: string) => void;
}

export function TurnControlPanel({
  state,
  board,
  distancesToGoal,
  diceAnimPhase,
  previewDice,
  isHopping,
  onRollDice,
  onUseCard,
  onPickExact,
  onCancelExact,
  onChooseBranch,
}: TurnControlPanelProps) {
  const player = state.players[state.currentPlayerIndex];
  const currentStation = board.stations.find((s) => s.id === player.stationId);
  const distToGoal = distancesToGoal[player.stationId] ?? 0;
  const modeMeta = DRINK_MODE_META[player.drinkMode];

  // 分岐候補を目的地に近い順にソート
  const branchItems = state.branchOptions
    .map((id) => ({
      id,
      station: board.stations.find((s) => s.id === id)!,
      dist: distancesToGoal[id] ?? 99,
    }))
    .filter((item) => Boolean(item.station))
    .sort((a, b) => a.dist - b.dist);

  const minBranchDist = branchItems[0]?.dist ?? 99;

  const isDiceBusy = diceAnimPhase !== 'idle';
  const totalPreview = previewDice.reduce((a, b) => a + b, 0);
  const totalRolled = state.lastDiceRolls.reduce((a, b) => a + b, 0);

  return (
    <aside className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* 現在の手番ヘッダー */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <span className="train-swatch" style={{ background: player.colorHex, flexShrink: 0 }}>
            {player.emoji}
          </span>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: '0.78rem',
                fontWeight: 900,
                color: 'var(--color-ink-muted)',
                whiteSpace: 'nowrap',
              }}
            >
              いまの手番（{modeMeta.badge} {modeMeta.shortLabel}）
            </div>
            <div className="page-heading" style={{ fontSize: '1.35rem' }}>
              {player.name}
            </div>
          </div>
        </div>
        <div style={{ textAlign: 'right', whiteSpace: 'nowrap', marginLeft: 'auto' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--color-ink-muted)' }}>
            現在地：{currentStation?.name}
          </div>
          <div style={{ fontSize: '0.92rem', fontWeight: 900, color: 'var(--color-primary)' }}>
            目的地まで最短 {distToGoal}マス
          </div>
        </div>
      </div>

      {/* 発動中の効果バッジ */}
      {(player.hasBarrier ||
        player.hasDelegate ||
        state.doublePointsThisTurn ||
        state.pendingDiceCount > 1) && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {state.pendingDiceCount > 1 && (
            <span className="badge badge-yellow">🚆 サイコロ {state.pendingDiceCount}個！</span>
          )}
          {state.doublePointsThisTurn && (
            <span className="badge badge-fever">✨ このターンpt2倍！</span>
          )}
          {player.hasBarrier && <span className="badge badge-blue">🛡️ 休肝日バリア待機中</span>}
          {player.hasDelegate && <span className="badge badge-yellow">👉 指名飲み権あり</span>}
        </div>
      )}

      {/* ターン開始フェーズ：サイコロ回転・インパクト演出・ぴったりカード選択 */}
      {state.phase === 'turn_start' && (
        <div>
          {state.awaitingExactPick && !isDiceBusy ? (
            <div className="panel-muted">
              <div style={{ fontWeight: 900, marginBottom: 10 }}>
                🎯 ぴったりカード！進みたいマス数を選ぼう：
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 6 }}>
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <button
                    key={n}
                    id={`btn-exact-${n}`}
                    type="button"
                    className="btn btn-gold"
                    style={{ padding: '10px 0' }}
                    onClick={() => onPickExact(n)}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="btn btn-sm"
                style={{ marginTop: 10, width: '100%' }}
                onClick={onCancelExact}
              >
                キャンセル
              </button>
            </div>
          ) : (
            <div>
              {isDiceBusy && (
                <div style={{ marginBottom: 10 }}>
                  <div className="dice-stage">
                    {previewDice.map((val, i) => (
                      <span
                        key={i}
                        className={`die-face ${
                          diceAnimPhase === 'rolling' ? 'die-rolling' : 'die-impact'
                        }`}
                      >
                        {val}
                      </span>
                    ))}
                  </div>
                  {diceAnimPhase === 'impact' && (
                    <div className="dice-impact-callout">
                      ドン！ {totalPreview}マス 進む！！
                    </div>
                  )}
                </div>
              )}

              <button
                id="btn-roll-dice"
                type="button"
                className="btn btn-primary btn-lg"
                style={{ width: '100%', fontSize: '1.2rem' }}
                disabled={isDiceBusy}
                onClick={onRollDice}
              >
                <Dices size={24} />
                {diceAnimPhase === 'rolling'
                  ? 'サイコロ高速回転中…！'
                  : diceAnimPhase === 'impact'
                    ? `${totalPreview} が出た！出発進行！`
                    : state.pendingDiceCount > 1
                      ? `サイコロを ${state.pendingDiceCount}個 振る！`
                      : 'サイコロを振る！'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* 自動1マス移動中（またはホップアニメーション中） */}
      {(state.phase === 'stepping' || (state.phase === 'choose_branch' && isHopping)) && (
        <div className="panel-muted" style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className="dice-stage" style={{ margin: 0, minHeight: 54 }}>
            {state.lastDiceRolls.map((val, i) => (
              <span key={i} className="die-face" style={{ width: 46, height: 46, fontSize: '1.4rem' }}>
                {val}
              </span>
            ))}
            {state.lastDiceRolls.length > 1 && (
              <span className="display-heading" style={{ fontSize: '1.15rem' }}>
                ＝ {totalRolled}
              </span>
            )}
          </div>
          <div className="page-heading" style={{ fontSize: '1.1rem', color: 'var(--color-primary)' }}>
            🚃 ガタンゴトン移動中… あと {isHopping ? state.remainingSteps + 1 : state.remainingSteps} マス！
          </div>
        </div>
      )}

      {/* 分岐点一時停止：進む方向を選択 */}
      {state.phase === 'choose_branch' && !isHopping && (
        <div className="panel-muted" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
            <strong style={{ fontSize: '0.96rem', color: 'var(--color-primary)' }}>
              🔀 分岐点！進む方向を選ぼう
            </strong>
            <span className="badge badge-red">あと {state.remainingSteps} マス</span>
          </div>

          <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--color-ink-muted)', textWrap: 'balance' }}>
            路線図の光っている駅・矢印をタップするか、下のボタンから方向を選んでください！
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {branchItems.map((item, idx) => {
              const isShortest = item.dist === minBranchDist;
              return (
                <button
                  key={item.id}
                  id={`btn-branch-${item.id}`}
                  type="button"
                  className={`btn ${isShortest && idx === 0 ? 'btn-gold' : ''}`}
                  style={{
                    width: '100%',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 6,
                    padding: '10px 14px',
                  }}
                  onClick={() => onChooseBranch(item.id)}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
                    <ArrowRight size={17} />
                    <strong>{item.station.name}</strong> 方面
                  </span>
                  <span style={{ fontSize: '0.78rem', fontWeight: 900, whiteSpace: 'nowrap' }}>
                    {item.dist === 0
                      ? '★ 目的地！'
                      : isShortest
                        ? `★最短 (あと${item.dist}マス)`
                        : `あと${item.dist}マス`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* カード手札トレイ */}
      <div>
        <div className="section-title" style={{ fontSize: '0.92rem', marginBottom: 8 }}>
          <Sparkles size={16} color="var(--color-gold)" />
          <span>
            手札カード（{player.cards.length} / 4）
            {state.cardUsedThisTurn && '・このターン使用済み'}
          </span>
        </div>

        {player.cards.length === 0 ? (
          <div
            style={{
              fontSize: '0.82rem',
              color: 'var(--color-ink-muted)',
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--color-surface-muted)',
            }}
          >
            黄マスに止まるとカードが手に入ります（下位ほど大逆転カードが出やすい！）
          </div>
        ) : (
          <div className="cards-grid">
            {player.cards.map((cardId, idx) => {
              const card = CARD_DEFINITIONS[cardId];
              const canUse =
                state.phase === 'turn_start' && !state.cardUsedThisTurn && !isDiceBusy;
              return (
                <button
                  key={`${cardId}-${idx}`}
                  id={`btn-use-card-${idx}`}
                  type="button"
                  disabled={!canUse}
                  className={`hand-card-btn ${card.category === 'comeback' ? 'hand-card-comeback' : ''}`}
                  onClick={() => onUseCard(idx)}
                >
                  <span style={{ fontWeight: 900, fontSize: '0.88rem' }}>
                    {card.emoji} {card.name}
                  </span>
                  <span style={{ fontSize: '0.73rem', color: 'var(--color-ink-muted)', lineHeight: 1.35 }}>
                    {card.description}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 最新ログ */}
      <div>
        <div style={{ fontSize: '0.82rem', fontWeight: 900, marginBottom: 6, color: 'var(--color-ink-muted)' }}>
          📜 運行ログ
        </div>
        <ul className="log-list">
          {state.logs.slice(0, 6).map((log) => (
            <li key={log.id} className="log-item">
              <strong>T{log.turn}:</strong> {log.message}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
