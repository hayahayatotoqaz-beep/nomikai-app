import { Dices, Navigation, Sparkles } from 'lucide-react';
import { CARD_DEFINITIONS } from '../../data/cards';
import type { BoardMap } from '../../data/maps';
import { DRINK_MODE_META } from '../../data/prompts';
import type { GameState } from '../../engine/types';

interface TurnControlPanelProps {
  state: GameState;
  board: BoardMap;
  distancesToGoal: Record<string, number>;
  isRollingAnim: boolean;
  previewDice: number[];
  onRollDice: () => void;
  onUseCard: (cardIndex: number) => void;
  onPickExact: (val: number) => void;
  onCancelExact: () => void;
  onSelectStation: (stationId: string) => void;
}

export function TurnControlPanel({
  state,
  board,
  distancesToGoal,
  isRollingAnim,
  previewDice,
  onRollDice,
  onUseCard,
  onPickExact,
  onCancelExact,
  onSelectStation,
}: TurnControlPanelProps) {
  const player = state.players[state.currentPlayerIndex];
  const currentStation = board.stations.find((s) => s.id === player.stationId);
  const distToGoal = distancesToGoal[player.stationId] ?? 0;
  const modeMeta = DRINK_MODE_META[player.drinkMode];

  // 到達可能駅の中で目的地に一番近い「おすすめ駅」を計算
  const reachableList = Object.keys(state.reachablePaths).map((id) => ({
    id,
    station: board.stations.find((s) => s.id === id)!,
    dist: distancesToGoal[id] ?? 99,
  }));
  reachableList.sort((a, b) => a.dist - b.dist);
  const recommended = reachableList[0];

  const diceToShow = isRollingAnim ? previewDice : state.lastDiceRolls;
  const totalRoll = state.lastDiceRolls.reduce((a, b) => a + b, 0);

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

      {/* ターン開始フェーズ：サイコロまたはぴったり選択 */}
      {state.phase === 'turn_start' && (
        <div>
          {state.awaitingExactPick ? (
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
              {isRollingAnim && (
                <div className="dice-stage">
                  {diceToShow.map((val, i) => (
                    <span key={i} className="die-face die-rolling">
                      {val}
                    </span>
                  ))}
                </div>
              )}

              <button
                id="btn-roll-dice"
                type="button"
                className="btn btn-primary btn-lg"
                style={{ width: '100%', fontSize: '1.2rem' }}
                disabled={isRollingAnim}
                onClick={onRollDice}
              >
                <Dices size={24} />
                {isRollingAnim
                  ? 'サイコロ回転中…！'
                  : state.pendingDiceCount > 1
                    ? `サイコロを ${state.pendingDiceCount}個 振る！`
                    : 'サイコロを振る！'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* 行き先選択フェーズ */}
      {state.phase === 'choose_destination' && (
        <div className="panel-muted" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="dice-stage" style={{ margin: 0 }}>
            {state.lastDiceRolls.map((val, i) => (
              <span key={i} className="die-face">
                {val}
              </span>
            ))}
            {state.lastDiceRolls.length > 1 && (
              <span className="display-heading" style={{ fontSize: '1.35rem' }}>
                ＝ {totalRoll}マス！
              </span>
            )}
          </div>

          <div style={{ fontWeight: 900, fontSize: '0.88rem', textAlign: 'center', textWrap: 'balance' }}>
            路線図の光っている駅をタップするか、下から選ぼう！
          </div>

          {recommended && (
            <button
              id="btn-move-recommended"
              type="button"
              className="btn btn-gold"
              style={{ width: '100%' }}
              onClick={() => onSelectStation(recommended.id)}
            >
              <Navigation size={18} />
              {recommended.dist === 0
                ? `★ 目的地「${recommended.station.name}」へ飛び込む！`
                : `おすすめ：「${recommended.station.name}」へ進む（目的地まで${recommended.dist}マス）`}
            </button>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {reachableList.slice(0, 6).map((item) => (
              <button
                key={item.id}
                type="button"
                className="btn btn-sm"
                onClick={() => onSelectStation(item.id)}
              >
                {item.station.name}
                <span style={{ opacity: 0.7 }}>
                  ({item.dist === 0 ? '★' : `${item.dist}マス`})
                </span>
              </button>
            ))}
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
                state.phase === 'turn_start' && !state.cardUsedThisTurn && !isRollingAnim;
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
