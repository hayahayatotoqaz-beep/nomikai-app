import { ArrowRight, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { useMemo, useState } from 'react';
import { SplitBillCalculator } from '../components/result/SplitBillCalculator';
import {
  aggregateAwardBonuses,
  computeSecretAwards,
  rankPlayers,
  type SecretAwardResult,
} from '../engine/awards';
import type { PlayerState } from '../engine/types';
import { sound } from '../utils/sound';

interface ResultPageProps {
  players: PlayerState[];
  onPlayAgain: () => void;
  onGoHome: () => void;
}

type ResultStage = 'provisional' | 'voting' | 'awards' | 'final';

export function ResultPage({ players, onPlayAgain, onGoHome }: ResultPageProps) {
  const [stage, setStage] = useState<ResultStage>('provisional');
  const [voterIndex, setVoterIndex] = useState(0);
  const [mvpVotes, setMvpVotes] = useState<Record<string, string>>({});
  const [awards, setAwards] = useState<SecretAwardResult[]>([]);
  const [revealedCount, setRevealedCount] = useState(0);

  const provisionalRank = useMemo(() => rankPlayers(players), [players]);
  const provisionalRankById = useMemo(
    () => new Map(provisionalRank.map((r) => [r.player.id, r.rank])),
    [provisionalRank]
  );

  const revealedAwards = awards.slice(0, revealedCount);
  const bonusesSoFar = useMemo(() => aggregateAwardBonuses(revealedAwards), [revealedAwards]);
  const finalRank = useMemo(() => rankPlayers(players, bonusesSoFar), [players, bonusesSoFar]);

  const startAwardsPhase = (votes: Record<string, string>) => {
    const computed = computeSecretAwards(players, votes);
    setAwards(computed);
    setRevealedCount(0);
    setStage('awards');
    if (computed.length === 0) {
      setStage('final');
    }
  };

  const handleVote = (targetPlayerId: string) => {
    const voter = players[voterIndex];
    const nextVotes = { ...mvpVotes, [voter.id]: targetPlayerId };
    setMvpVotes(nextVotes);
    sound.playCard();

    if (voterIndex + 1 < players.length) {
      setVoterIndex(voterIndex + 1);
    } else {
      startAwardsPhase(nextVotes);
    }
  };

  const handleRevealNextAward = () => {
    if (revealedCount < awards.length) {
      sound.playDrumroll();
      setRevealedCount((c) => c + 1);
    } else {
      sound.playFanfare();
      setStage('final');
    }
  };

  return (
    <main className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ textAlign: 'center' }}>
        <h1 className="page-heading" style={{ fontSize: 'clamp(1.5rem, 4vw, 2.05rem)', color: 'var(--color-primary)' }}>
          {stage === 'provisional' && '🏁 全ターン終了！まずは仮順位！'}
          {stage === 'voting' && '🎤 ベスト盛り上げ賞 投票タイム！'}
          {stage === 'awards' && '🥁 シークレット特別賞 発表！！'}
          {stage === 'final' && '👑 最終結果＆お会計割り勘'}
        </h1>
      </div>

      {/* 1. 仮順位表示 */}
      {stage === 'provisional' && (
        <section className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <p style={{ margin: 0, fontWeight: 800, color: 'var(--color-ink-muted)' }}>
            ここまでの通常ポイント順位です。ただし…このあと<strong>シークレット特別賞（最大+1,000pt相当）</strong>で順位がひっくり返るかも！？
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {provisionalRank.map((rp) => (
              <div
                key={rp.player.id}
                className={`rank-row ${rp.rank === 1 ? 'rank-row-first' : ''}`}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className="display-heading" style={{ fontSize: '1.25rem', minWidth: 44 }}>
                    {rp.rank}位
                  </span>
                  <span style={{ fontSize: '1.35rem' }}>{rp.player.emoji}</span>
                  <strong>{rp.player.name}</strong>
                </div>
                <div className="display-heading" style={{ fontSize: '1.15rem' }}>
                  {rp.points.toLocaleString()}pt
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 6 }}>
            <button
              id="btn-go-voting"
              type="button"
              className="btn btn-primary btn-lg"
              style={{ flex: 1 }}
              onClick={() => {
                sound.playCard();
                setStage('voting');
              }}
            >
              <Sparkles size={20} />
              ベスト盛り上げ投票＆特別賞発表へ！
            </button>
            <button
              id="btn-skip-voting"
              type="button"
              className="btn"
              onClick={() => startAwardsPhase({})}
            >
              投票をスキップして特別賞へ
            </button>
          </div>
        </section>
      )}

      {/* 2. ベスト盛り上げ賞投票 */}
      {stage === 'voting' && (
        <section className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="panel-muted">
            <div style={{ fontSize: '0.84rem', fontWeight: 900, color: 'var(--color-primary)' }}>
              投票 {voterIndex + 1} / {players.length}人目
            </div>
            <div className="display-heading" style={{ fontSize: '1.35rem', marginTop: 4 }}>
              {players[voterIndex].emoji} {players[voterIndex].name} の番！
            </div>
            <p style={{ margin: '4px 0 0', fontSize: '0.9rem', fontWeight: 700 }}>
              今日いちばん飲み会を盛り上げてくれた人（自分以外）を1人タップしてね！（最多票に +400pt！）
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
            {players
              .filter((p) => p.id !== players[voterIndex].id)
              .map((candidate) => (
                <button
                  key={candidate.id}
                  id={`btn-vote-${candidate.id}`}
                  type="button"
                  className="btn btn-gold btn-lg"
                  onClick={() => handleVote(candidate.id)}
                >
                  <span>{candidate.emoji}</span>
                  <span>{candidate.name}</span>
                </button>
              ))}
          </div>
        </section>
      )}

      {/* 3. シークレット特別賞 ドラムロール発表 */}
      {stage === 'awards' && (
        <section className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <p style={{ margin: 0, fontWeight: 800, color: 'var(--color-ink-muted)' }}>
            全{awards.length}つの特別賞を1つずつ発表します！ボタンを押してオープン！
          </p>

          {revealedAwards.length === 0 ? (
            <div className="prompt-callout" style={{ textAlign: 'center' }}>
              🥁 ドラムロール待機中…！最初の特別賞を開けよう！
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {revealedAwards.map((award) => {
                const winnerNames = award.winnerIds
                  .map((id) => players.find((p) => p.id === id))
                  .filter(Boolean)
                  .map((p) => `${p!.emoji}${p!.name}`)
                  .join(' ・ ');

                return (
                  <div
                    key={award.id}
                    className="panel-muted"
                    style={{ borderColor: 'var(--color-primary)', borderWidth: 2.5 }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '1.1rem' }}>
                        {award.emoji} {award.title}
                      </strong>
                      <span className="badge badge-fever">+{award.bonusPoints}pt！</span>
                    </div>
                    <p style={{ margin: '4px 0 8px', fontSize: '0.84rem', color: 'var(--color-ink-muted)' }}>
                      {award.description}（{award.metricLabel}）
                    </p>
                    <div className="display-heading" style={{ fontSize: '1.25rem', color: 'var(--color-primary)' }}>
                      🏆 受賞：{winnerNames}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <button
            id="btn-reveal-next-award"
            type="button"
            className="btn btn-primary btn-lg"
            onClick={handleRevealNextAward}
          >
            {revealedCount < awards.length ? (
              <>
                <Sparkles size={20} />
                特別賞 {revealedCount + 1} / {awards.length} を発表する！
              </>
            ) : (
              <>
                <ArrowRight size={20} />
                最終順位＆割り勘結果を見る！！
              </>
            )}
          </button>
        </section>
      )}

      {/* 4. 最終順位（逆転表示）＆割り勘計算機 */}
      {stage === 'final' && (
        <>
          <section className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 className="section-title" style={{ fontSize: '1.15rem' }}>
              <Trophy size={20} color="var(--color-gold)" />
              最終順位（特別賞ボーナス反映後）
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {finalRank.map((rp) => {
                const prevRank = provisionalRankById.get(rp.player.id) ?? rp.rank;
                const rankJump = prevRank - rp.rank;
                const bonus = bonusesSoFar[rp.player.id] ?? 0;

                return (
                  <div
                    key={rp.player.id}
                    className={`rank-row ${rp.rank === 1 ? 'rank-row-first' : ''}`}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <span className="display-heading" style={{ fontSize: '1.35rem', minWidth: 48 }}>
                        {rp.rank === 1 ? '👑1位' : `${rp.rank}位`}
                      </span>
                      <span style={{ fontSize: '1.4rem' }}>{rp.player.emoji}</span>
                      <div>
                        <strong style={{ fontSize: '1.05rem' }}>{rp.player.name}</strong>
                        <div style={{ fontSize: '0.76rem', opacity: 0.85 }}>
                          目的地{rp.player.stats.destinationsReached}回 / 赤マス{rp.player.stats.redLandings}回 / カード{rp.player.stats.cardsUsed}回
                        </div>
                      </div>
                      {rankJump > 0 && (
                        <span className="badge badge-fever">
                          🔥 {prevRank}位→{rp.rank}位 大逆転！
                        </span>
                      )}
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div className="display-heading" style={{ fontSize: '1.2rem' }}>
                        {rp.points.toLocaleString()}pt
                      </div>
                      {bonus > 0 && (
                        <div style={{ fontSize: '0.76rem', fontWeight: 900, color: 'var(--color-primary)' }}>
                          （特別賞 +{bonus}pt）
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <SplitBillCalculator rankedPlayers={finalRank} />

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button
              id="btn-result-play-again"
              type="button"
              className="btn btn-primary btn-lg"
              onClick={onPlayAgain}
            >
              <RotateCcw size={20} />
              もう一戦遊ぶ！
            </button>
            <button
              id="btn-result-home"
              type="button"
              className="btn btn-lg"
              onClick={onGoHome}
            >
              タイトルへ戻る
            </button>
          </div>
        </>
      )}
    </main>
  );
}
