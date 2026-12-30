import { CARD_DEFINITIONS } from '../../data/cards';
import { DRINK_MODE_META, GENRE_META, resolvePromptText } from '../../data/prompts';
import type { PlayerState, StationEventData } from '../../engine/types';

interface StationEventModalProps {
  event: StationEventData;
  currentPlayer: PlayerState;
  players: PlayerState[];
  onDelegate: (targetPlayerId: string) => void;
  onResolve: (outcome?: 'clear' | 'pass', replaceCardIndex?: number) => void;
}

export function StationEventModal({
  event,
  currentPlayer,
  players,
  onDelegate,
  onResolve,
}: StationEventModalProps) {
  if (event.kind === 'destination') {
    return (
      <div className="modal-backdrop">
        <div className="modal-card" role="dialog" aria-modal="true" aria-label="目的地到着">
          <div className="modal-header modal-header-goal">
            <div style={{ fontSize: '0.85rem', fontWeight: 900 }}>🎉 目的地 一番乗り！！</div>
            <h2 className="display-heading" style={{ fontSize: '1.55rem', marginTop: 4 }}>
              ★ {event.stationName} 到着！
            </h2>
          </div>
          <div className="modal-body">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span className="badge badge-yellow" style={{ fontSize: '0.95rem', padding: '5px 12px' }}>
                {currentPlayer.emoji} {currentPlayer.name} に +{event.bonusPoints}pt！
              </span>
              {event.isFever && <span className="badge badge-fever">🔥 終盤フィーバー2倍</span>}
              {event.wasDoubled && <span className="badge badge-yellow">✨ pt2倍カード</span>}
            </div>

            <div className="prompt-callout">
              🍻 到着乾杯ボーナス！
              <br />
              <strong>{currentPlayer.name} 以外の全員</strong>は「{event.localDrink}」気分でひとくち乾杯しよう！（ノンアルの人はソフトドリンクで乾杯！）
            </div>

            <div className="panel-muted" style={{ fontWeight: 800, fontSize: '0.92rem' }}>
              📍 次の目的地は <strong>「{event.nextDestinationName}」</strong> に決定！
            </div>

            <button
              id="btn-resolve-destination"
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => onResolve('clear')}
            >
              みんなで乾杯して次へ！
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (event.kind === 'blue') {
    return (
      <div className="modal-backdrop">
        <div className="modal-card" role="dialog" aria-modal="true" aria-label="青マス到着">
          <div className="modal-header modal-header-blue">
            <div style={{ fontSize: '0.85rem', fontWeight: 900 }}>💙 プラス駅（青マス）</div>
            <h2 className="display-heading" style={{ fontSize: '1.45rem', marginTop: 4 }}>
              {event.stationName}
            </h2>
          </div>
          <div className="modal-body">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className="badge badge-blue" style={{ fontSize: '0.95rem', padding: '5px 12px' }}>
                +{event.bonusPoints}pt GET！
              </span>
              {event.isFever && <span className="badge badge-fever">🔥 終盤2倍</span>}
              <span style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--color-ink-muted)' }}>
                名物：{event.localDrink}
              </span>
            </div>

            <div className="prompt-callout">{event.actionText}</div>

            <button
              id="btn-resolve-blue"
              type="button"
              className="btn btn-secondary btn-lg"
              onClick={() => onResolve('clear')}
            >
              ポイントを受け取って次へ！
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (event.kind === 'red') {
    const targetPlayer = players.find((p) => p.id === event.targetPlayerId) ?? currentPlayer;
    const modeMeta = DRINK_MODE_META[targetPlayer.drinkMode];
    const genreMeta = GENRE_META[event.prompt.genre];
    const resolvedText = resolvePromptText(event.prompt, targetPlayer.drinkMode);
    const otherPlayers = players.filter((p) => p.id !== currentPlayer.id);

    return (
      <div className="modal-backdrop">
        <div className="modal-card" role="dialog" aria-modal="true" aria-label="赤マスお題">
          <div className="modal-header modal-header-red">
            <div style={{ fontSize: '0.85rem', fontWeight: 900 }}>
              ❤️ 飲み＆お題駅（{event.localDrink}）
            </div>
            <h2 className="display-heading" style={{ fontSize: '1.45rem', marginTop: 4 }}>
              {event.stationName}
            </h2>
          </div>

          <div className="modal-body">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <span className="badge badge-red">
                {genreMeta.emoji} {genreMeta.label}
              </span>
              <span className="badge badge-yellow">
                挑戦者：{targetPlayer.emoji} {targetPlayer.name}（{modeMeta.badge} {modeMeta.shortLabel}）
              </span>
              {event.delegatedFromName && (
                <span className="badge badge-blue">👉 {event.delegatedFromName}から指名パス！</span>
              )}
            </div>

            {event.shieldedByBarrier ? (
              <div
                className="prompt-callout"
                style={{ background: 'var(--station-blue-light)' }}
              >
                🛡️ <strong>休肝日バリア発動！</strong>
                <br />
                お題＆飲みをノーリスクで回避し、クリア報酬 <strong>+{event.clearPoints}pt</strong> をそのままGET！
              </div>
            ) : (
              <div className="prompt-callout">{resolvedText}</div>
            )}

            {/* 指名飲みカード待機中なら相手を選べる */}
            {event.canDelegate && otherPlayers.length > 0 && (
              <div className="panel-muted">
                <div style={{ fontWeight: 900, fontSize: '0.88rem', marginBottom: 8 }}>
                  👉 指名飲みカード発動可能！誰にお題をパスする？
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {otherPlayers.map((op) => (
                    <button
                      key={op.id}
                      type="button"
                      className="btn btn-sm btn-gold"
                      onClick={() => onDelegate(op.id)}
                    >
                      {op.emoji} {op.name} にパス
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: event.shieldedByBarrier ? '1fr' : '1.4fr 1fr', gap: 10 }}>
              <button
                id="btn-resolve-red-clear"
                type="button"
                className="btn btn-mint btn-lg"
                onClick={() => onResolve('clear')}
              >
                {event.shieldedByBarrier
                  ? `バリアでクリア！ (+${event.clearPoints}pt)`
                  : `クリア！ (+${event.clearPoints}pt)`}
              </button>

              {!event.shieldedByBarrier && (
                <button
                  id="btn-resolve-red-pass"
                  type="button"
                  className="btn"
                  onClick={() => onResolve('pass')}
                >
                  無理せずパス ({event.passPenalty}pt)
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (event.kind === 'yellow_event') {
    return (
      <div className="modal-backdrop">
        <div className="modal-card" role="dialog" aria-modal="true" aria-label="全員参加イベント">
          <div className="modal-header modal-header-yellow">
            <div style={{ fontSize: '0.85rem', fontWeight: 900 }}>💛 黄マス突発イベント！</div>
            <h2 className="display-heading" style={{ fontSize: '1.45rem', marginTop: 4 }}>
              {event.stationName}・全員乾杯！
            </h2>
          </div>
          <div className="modal-body">
            <div className="prompt-callout">{event.prompt.text}</div>
            <button
              id="btn-resolve-yellow-event"
              type="button"
              className="btn btn-gold btn-lg"
              onClick={() => onResolve('clear')}
            >
              イベント完了！（+{event.bonusPoints}pt）
            </button>
          </div>
        </div>
      </div>
    );
  }

  // yellow_card
  const cardDef = CARD_DEFINITIONS[event.drawnCardId];
  return (
    <div className="modal-backdrop">
      <div className="modal-card" role="dialog" aria-modal="true" aria-label="カード獲得">
        <div className="modal-header modal-header-yellow">
          <div style={{ fontSize: '0.85rem', fontWeight: 900 }}>🃏 カード駅（黄マス）</div>
          <h2 className="display-heading" style={{ fontSize: '1.45rem', marginTop: 4 }}>
            {cardDef.emoji} {cardDef.name} を引いた！
          </h2>
        </div>

        <div className="modal-body">
          <div className="prompt-callout">
            <div style={{ fontSize: '0.82rem', color: 'var(--color-ink-muted)', marginBottom: 4 }}>
              {cardDef.category === 'comeback'
                ? '🔥 大逆転カード！'
                : cardDef.category === 'move'
                  ? '🚆 移動系カード'
                  : '🛡️ 防御・飲み系カード'}
            </div>
            {cardDef.description}
          </div>

          {!event.handFull ? (
            <button
              id="btn-resolve-yellow-card"
              type="button"
              className="btn btn-gold btn-lg"
              onClick={() => onResolve('clear')}
            >
              手札に加えて次へ！
            </button>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontWeight: 900, fontSize: '0.9rem' }}>
                手札がいっぱいです！入れ替えるカードを選んでください：
              </div>
              <div className="cards-grid">
                {currentPlayer.cards.map((cid, idx) => {
                  const existing = CARD_DEFINITIONS[cid];
                  return (
                    <button
                      key={`${cid}-${idx}`}
                      type="button"
                      className="hand-card-btn"
                      onClick={() => onResolve('clear', idx)}
                    >
                      <strong>
                        {existing.emoji} {existing.name}
                      </strong>
                      <span style={{ fontSize: '0.74rem', color: 'var(--color-ink-muted)' }}>
                        これを捨てて入れ替え
                      </span>
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                className="btn"
                onClick={() => onResolve('pass')}
              >
                引いたカードは諦める
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
