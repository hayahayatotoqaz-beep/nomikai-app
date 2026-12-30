import { Map, Play, RotateCcw, SlidersHorizontal, Sparkles } from 'lucide-react';
import { APP_CONFIG } from '../config/gameBalance';
import { BOARD_MAPS } from '../data/maps';

interface TitlePageProps {
  selectedMapId: string;
  hasSavedGame: boolean;
  customPromptCount: number;
  onSelectMap: (mapId: string) => void;
  onStartNew: () => void;
  onResumeGame: () => void;
  onOpenPrompts: () => void;
}

export function TitlePage({
  selectedMapId,
  hasSavedGame,
  customPromptCount,
  onSelectMap,
  onStartNew,
  onResumeGame,
  onOpenPrompts,
}: TitlePageProps) {
  return (
    <main className="page-container">
      {/* 駅名看板風ヒーロー */}
      <section className="hero-section">
        <div className="station-sign">
          <div style={{ fontSize: '0.82rem', fontWeight: 900, color: 'var(--color-ink-muted)' }}>
            🚃 飲み会ボードゲーム急行
          </div>
          <h1 className="hero-title">{APP_CONFIG.title}</h1>
          <div className="station-sign-bar" />
          <p className="hero-subtitle">{APP_CONFIG.subtitle}</p>
        </div>

        <p
          style={{
            maxWidth: 600,
            margin: 0,
            fontSize: '0.96rem',
            fontWeight: 700,
            color: 'var(--color-ink-muted)',
          }}
        >
          スマホ1台をみんなで囲んで遊べる桃鉄テーマの飲み会すごろく！
          目的地レース・下位救済カード・終盤2倍フィーバー・最後のシークレット特別賞で、
          お酒が強くなくても大逆転＆お会計がお得に！
        </p>

        <div className="hero-cta-row">
          <button
            id="btn-title-start"
            type="button"
            className="btn btn-primary btn-lg"
            onClick={onStartNew}
          >
            <Play size={20} />
            メンバー設定してスタート！
          </button>

          {hasSavedGame && (
            <button
              id="btn-title-resume"
              type="button"
              className="btn btn-gold btn-lg"
              onClick={onResumeGame}
            >
              <RotateCcw size={20} />
              前回の続きから再開
            </button>
          )}

          <button
            id="btn-title-prompts"
            type="button"
            className="btn btn-lg"
            onClick={onOpenPrompts}
          >
            <SlidersHorizontal size={19} />
            オリジナルお題を編集
            {customPromptCount > 0 && (
              <span className="badge badge-yellow">+{customPromptCount}件</span>
            )}
          </button>
        </div>
      </section>

      {/* マップ選択 */}
      <section className="panel" style={{ marginTop: 8 }}>
        <h2 className="section-title">
          <Map size={20} color="var(--color-secondary)" />
          路線図マップを選ぼう（あとから増やせる設計）
        </h2>

        <div className="map-grid">
          {BOARD_MAPS.map((map) => {
            const selected = map.id === selectedMapId;
            return (
              <button
                key={map.id}
                id={`btn-map-select-${map.id}`}
                type="button"
                className={`map-card ${selected ? 'map-card-selected' : ''}`}
                onClick={() => onSelectMap(map.id)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <strong style={{ fontSize: '1.08rem' }}>
                    {map.backdrop === 'japan' ? '🗾 ' : '🍻 '}
                    {map.name}
                  </strong>
                  <span className={`badge ${selected ? 'badge-red' : 'badge-yellow'}`}>
                    {selected ? '選択中' : `全${map.stations.length}駅`}
                  </span>
                </div>
                <div style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--color-primary)', marginTop: 6 }}>
                  {map.tagline}
                </div>
                <p style={{ margin: '6px 0 0', fontSize: '0.82rem', color: 'var(--color-ink-muted)' }}>
                  {map.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* 大逆転＆安心設計の3つのポイント */}
      <section className="feature-strip" aria-label="ゲームの特長">
        <div className="feature-box">
          <h3>
            <Sparkles size={16} style={{ verticalAlign: 'text-bottom' }} /> お酒の強さで勝敗が決まらない
          </h3>
          <p>
            順位は「乾杯pt」で決定。ノンアル＆少なめモードでも代替お題で完全同点！誰でも優勝を狙えます。
          </p>
        </div>
        <div className="feature-box">
          <h3>⚡ 最後まで読めない3大逆転ギミック</h3>
          <p>
            下位ほど強い「強奪・下剋上カード」、ラスト3ターン2倍フィーバー、さらに終了直前の「シークレット特別賞」で順位が激変！
          </p>
        </div>
        <div className="feature-box">
          <h3>🧾 順位連動のお会計割り勘計算機</h3>
          <p>
            合計金額を入れるだけで最終順位に合わせた傾斜割り勘を即計算！100円/500円丸め＆LINE共有コピー対応。
          </p>
        </div>
      </section>
    </main>
  );
}
