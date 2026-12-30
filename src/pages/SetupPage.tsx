import { ArrowLeft, Play, Plus, Trash2, Users } from 'lucide-react';
import { useState } from 'react';
import { APP_CONFIG, TRAIN_COLORS } from '../config/gameBalance';
import { BOARD_MAPS } from '../data/maps';
import {
  DRINK_MODE_META,
  GENRE_META,
  INTENSITY_META,
  type DrinkMode,
  type PromptGenre,
  type PromptIntensity,
} from '../data/prompts';
import type { GameSettings, SetupPlayerInput } from '../engine/types';

interface SetupPageProps {
  initialMapId: string;
  onBack: () => void;
  onStartGame: (settings: GameSettings, players: SetupPlayerInput[]) => void;
}

const DEFAULT_NAMES = ['タロウ', 'ハナコ', 'ケンジ', 'ユイ', 'リョウ', 'サクラ'];

function createDefaultPlayer(index: number): SetupPlayerInput {
  const train = TRAIN_COLORS[index % TRAIN_COLORS.length];
  return {
    name: DEFAULT_NAMES[index] ?? `プレイヤー${index + 1}`,
    colorId: train.id,
    colorHex: train.hex,
    emoji: train.emoji,
    drinkMode: 'normal',
  };
}

export function SetupPage({ initialMapId, onBack, onStartGame }: SetupPageProps) {
  const [mapId, setMapId] = useState(initialMapId);
  const [totalTurns, setTotalTurns] = useState<number>(APP_CONFIG.defaultTurns);
  const [intensity, setIntensity] = useState<PromptIntensity>('normal');
  const [enabledGenres, setEnabledGenres] = useState<PromptGenre[]>([
    'classic',
    'talk',
    'imitate',
    'confess',
    'everyone',
  ]);
  const [players, setPlayers] = useState<SetupPlayerInput[]>([
    createDefaultPlayer(0),
    createDefaultPlayer(1),
    createDefaultPlayer(2),
  ]);

  const toggleGenre = (genre: PromptGenre) => {
    setEnabledGenres((prev) => {
      if (prev.includes(genre)) {
        if (prev.length === 1) return prev; // 最低1ジャンルは残す
        return prev.filter((g) => g !== genre);
      }
      return [...prev, genre];
    });
  };

  const addPlayer = () => {
    if (players.length >= APP_CONFIG.maxPlayers) return;
    setPlayers((prev) => [...prev, createDefaultPlayer(prev.length)]);
  };

  const removePlayer = (index: number) => {
    if (players.length <= APP_CONFIG.minPlayers) return;
    setPlayers((prev) => prev.filter((_, i) => i !== index));
  };

  const updatePlayer = (index: number, patch: Partial<SetupPlayerInput>) => {
    setPlayers((prev) => prev.map((p, i) => (i === index ? { ...p, ...patch } : p)));
  };

  const cycleTrainColor = (index: number) => {
    const current = players[index];
    const currentIdx = TRAIN_COLORS.findIndex((c) => c.id === current.colorId);
    const next = TRAIN_COLORS[(currentIdx + 1) % TRAIN_COLORS.length];
    updatePlayer(index, { colorId: next.id, colorHex: next.hex, emoji: next.emoji });
  };

  const handleLaunch = () => {
    onStartGame(
      {
        mapId,
        totalTurns,
        intensity,
        enabledGenres,
      },
      players
    );
  };

  return (
    <main className="page-container">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <button id="btn-setup-back" type="button" className="btn btn-sm" onClick={onBack}>
          <ArrowLeft size={16} />
          タイトルへ戻る
        </button>
        <h1 className="page-heading" style={{ fontSize: '1.45rem' }}>
          出発準備・メンバー設定
        </h1>
        <div style={{ width: 96 }} />
      </div>

      <div className="setup-grid">
        {/* メンバー登録（飲み配慮モードつき） */}
        <section className="panel">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <h2 className="section-title" style={{ margin: 0 }}>
              <Users size={19} color="var(--color-primary)" />
              参加メンバー（{players.length} / {APP_CONFIG.maxPlayers}人）
            </h2>
            <button
              id="btn-add-player"
              type="button"
              className="btn btn-sm btn-gold"
              disabled={players.length >= APP_CONFIG.maxPlayers}
              onClick={addPlayer}
            >
              <Plus size={15} />
              メンバー追加
            </button>
          </div>

          <p style={{ margin: '0 0 12px', fontSize: '0.82rem', color: 'var(--color-ink-muted)' }}>
            電車のアイコンをタップすると色を変更できます。「ノンアル」に設定した人は、赤マスのお題が自動でソフトドリンク・トーク代替お題になります（ポイント獲得は同じ！）。
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {players.map((player, idx) => (
              <div key={idx} className="player-row">
                <button
                  type="button"
                  className="train-swatch"
                  style={{ background: player.colorHex }}
                  onClick={() => cycleTrainColor(idx)}
                  title="タップして電車カラーを変更"
                >
                  {player.emoji}
                </button>

                <input
                  id={`input-player-name-${idx}`}
                  type="text"
                  className="text-input"
                  value={player.name}
                  maxLength={14}
                  placeholder={`プレイヤー${idx + 1}`}
                  onChange={(e) => updatePlayer(idx, { name: e.target.value })}
                />

                <select
                  id={`select-player-mode-${idx}`}
                  className="select-input player-mode-select"
                  value={player.drinkMode}
                  onChange={(e) =>
                    updatePlayer(idx, { drinkMode: e.target.value as DrinkMode })
                  }
                  aria-label={`${player.name}の飲み配慮モード`}
                >
                  {(['normal', 'light', 'nonalc'] as DrinkMode[]).map((mode) => (
                    <option key={mode} value={mode}>
                      {DRINK_MODE_META[mode].badge} {DRINK_MODE_META[mode].label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={players.length <= APP_CONFIG.minPlayers}
                  onClick={() => removePlayer(idx)}
                  title="削除"
                  aria-label={`${player.name}を削除`}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* マップ・ターン数・お題設定 */}
        <section className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <h2 className="section-title">🗺️ 路線マップ</h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {BOARD_MAPS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`chip ${mapId === m.id ? 'chip-active' : ''}`}
                  onClick={() => setMapId(m.id)}
                >
                  {m.backdrop === 'japan' ? '🗾' : '🍻'} {m.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h2 className="section-title">⏱️ ターン数（ラスト3ターンは2倍フィーバー！）</h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {APP_CONFIG.turnOptions.map((turns) => (
                <button
                  key={turns}
                  id={`btn-turns-${turns}`}
                  type="button"
                  className={`chip ${totalTurns === turns ? 'chip-active' : ''}`}
                  onClick={() => setTotalTurns(turns)}
                >
                  {turns}ターン
                  {turns === 6
                    ? '（サクッと約10分）'
                    : turns === 10
                      ? '（定番）'
                      : turns === 15
                        ? '（じっくり）'
                        : '（ロング）'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h2 className="section-title">🔥 お題の強度</h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {(['soft', 'normal', 'hard'] as PromptIntensity[]).map((level) => (
                <button
                  key={level}
                  id={`btn-intensity-${level}`}
                  type="button"
                  className={`chip ${intensity === level ? 'chip-active' : ''}`}
                  onClick={() => setIntensity(level)}
                >
                  {INTENSITY_META[level].label}
                </button>
              ))}
            </div>
            <div style={{ fontSize: '0.79rem', color: 'var(--color-ink-muted)', marginTop: 4 }}>
              {INTENSITY_META[intensity].description}
            </div>
          </div>

          <div>
            <h2 className="section-title">🎭 出題するお題ジャンル</h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {(Object.keys(GENRE_META) as PromptGenre[]).map((genre) => {
                const active = enabledGenres.includes(genre);
                return (
                  <button
                    key={genre}
                    type="button"
                    className={`chip ${active ? 'chip-active' : ''}`}
                    onClick={() => toggleGenre(genre)}
                  >
                    {GENRE_META[genre].emoji} {GENRE_META[genre].label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <button
          id="btn-launch-game"
          type="button"
          className="btn btn-primary btn-lg"
          style={{ width: '100%', fontSize: '1.2rem' }}
          onClick={handleLaunch}
        >
          <Play size={22} />
          出発進行！ゲームスタート！
        </button>
      </div>
    </main>
  );
}
