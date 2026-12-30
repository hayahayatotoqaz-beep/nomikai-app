import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  DEFAULT_PROMPTS,
  GENRE_META,
  INTENSITY_META,
  type PromptGenre,
  type PromptIntensity,
  type PromptItem,
} from '../data/prompts';

interface PromptEditorPageProps {
  customPrompts: PromptItem[];
  onSaveCustomPrompts: (next: PromptItem[]) => void;
  onBack: () => void;
}

export function PromptEditorPage({
  customPrompts,
  onSaveCustomPrompts,
  onBack,
}: PromptEditorPageProps) {
  const [genre, setGenre] = useState<PromptGenre>('classic');
  const [intensity, setIntensity] = useState<PromptIntensity>('normal');
  const [text, setText] = useState('');
  const [nonAlcoholText, setNonAlcoholText] = useState('');
  const [filterGenre, setFilterGenre] = useState<PromptGenre | 'all'>('all');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    const altTrimmed =
      nonAlcoholText.trim() || `${trimmed}（※ノンアルの人はソフトドリンクでOK！）`;

    const newItem: PromptItem = {
      id: `custom-${Date.now()}`,
      genre,
      intensity,
      text: trimmed,
      nonAlcoholText: altTrimmed,
      isCustom: true,
      enabled: true,
    };

    onSaveCustomPrompts([newItem, ...customPrompts]);
    setText('');
    setNonAlcoholText('');
  };

  const handleDelete = (id: string) => {
    onSaveCustomPrompts(customPrompts.filter((p) => p.id !== id));
  };

  const handleToggle = (id: string) => {
    onSaveCustomPrompts(
      customPrompts.map((p) =>
        p.id === id ? { ...p, enabled: p.enabled === false } : p
      )
    );
  };

  const visibleDefault = DEFAULT_PROMPTS.filter(
    (p) => filterGenre === 'all' || p.genre === filterGenre
  );

  return (
    <main className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <button id="btn-editor-back" type="button" className="btn btn-sm" onClick={onBack}>
          <ArrowLeft size={16} />
          戻る
        </button>
        <h1 className="page-heading" style={{ fontSize: '1.4rem' }}>
          オリジナルお題・お酒エディター
        </h1>
        <div style={{ width: 64 }} />
      </div>

      {/* 新規追加フォーム */}
      <form className="panel" onSubmit={handleAdd} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 className="section-title" style={{ margin: 0 }}>
          <Plus size={19} color="var(--color-primary)" />
          内輪ネタ・好きなお酒のお題を追加する
        </h2>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
          <div>
            <label htmlFor="custom-genre" style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: 4 }}>
              ジャンル
            </label>
            <select
              id="custom-genre"
              className="select-input"
              value={genre}
              onChange={(e) => setGenre(e.target.value as PromptGenre)}
            >
              {(Object.keys(GENRE_META) as PromptGenre[]).map((g) => (
                <option key={g} value={g}>
                  {GENRE_META[g].emoji} {GENRE_META[g].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="custom-intensity" style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: 4 }}>
              強度
            </label>
            <select
              id="custom-intensity"
              className="select-input"
              value={intensity}
              onChange={(e) => setIntensity(e.target.value as PromptIntensity)}
            >
              {(['soft', 'normal', 'hard'] as PromptIntensity[]).map((lvl) => (
                <option key={lvl} value={lvl}>
                  {INTENSITY_META[lvl].label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="custom-text" style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: 4 }}>
            通常お題テキスト（必須）
          </label>
          <textarea
            id="custom-text"
            className="textarea-input"
            rows={2}
            placeholder="例：〇〇さんのモノマネを3秒やってからハイボールをひとくち飲む！"
            value={text}
            onChange={(e) => setText(e.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="custom-nonalc" style={{ display: 'block', fontSize: '0.82rem', fontWeight: 800, marginBottom: 4 }}>
            ノンアルプレイヤー向けの代替お題（省略すると自動補完されます）
          </label>
          <textarea
            id="custom-nonalc"
            className="textarea-input"
            rows={2}
            placeholder="例：〇〇さんのモノマネを5秒全力でやり切る！"
            value={nonAlcoholText}
            onChange={(e) => setNonAlcoholText(e.target.value)}
          />
        </div>

        <button id="btn-add-custom-prompt" type="submit" className="btn btn-primary">
          <Plus size={18} />
          カスタムお題を保存する（ブラウザに自動保存）
        </button>
      </form>

      {/* カスタムお題一覧 */}
      <section className="panel">
        <h2 className="section-title">
          ✨ 登録済みのオリジナルお題（{customPrompts.length}件）
        </h2>
        {customPrompts.length === 0 ? (
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--color-ink-muted)' }}>
            まだオリジナルお題はありません。上のフォームからメンバーだけの内輪お題を追加してみてください！
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {customPrompts.map((p) => (
              <div
                key={p.id}
                className="panel-muted"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: 10,
                  opacity: p.enabled === false ? 0.55 : 1,
                }}
              >
                <div>
                  <div style={{ display: 'flex', gap: 6, marginBottom: 4, flexWrap: 'wrap' }}>
                    <span className="badge badge-yellow">
                      {GENRE_META[p.genre].emoji} {GENRE_META[p.genre].label}
                    </span>
                    <span className="badge badge-blue">{INTENSITY_META[p.intensity].label}</span>
                  </div>
                  <div style={{ fontWeight: 800, fontSize: '0.92rem' }}>{p.text}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--color-ink-muted)', marginTop: 2 }}>
                    🍵 ノンアル時：{p.nonAlcoholText}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => handleToggle(p.id)}
                  >
                    {p.enabled === false ? 'OFF' : 'ON'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => handleDelete(p.id)}
                    aria-label="削除"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* デフォルトお題プレビュー */}
      <section className="panel">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          <h2 className="section-title" style={{ margin: 0 }}>
            📚 内蔵プリセットお題（全{DEFAULT_PROMPTS.length}件）
          </h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            <button
              type="button"
              className={`chip ${filterGenre === 'all' ? 'chip-active' : ''}`}
              onClick={() => setFilterGenre('all')}
            >
              すべて
            </button>
            {(Object.keys(GENRE_META) as PromptGenre[]).map((g) => (
              <button
                key={g}
                type="button"
                className={`chip ${filterGenre === g ? 'chip-active' : ''}`}
                onClick={() => setFilterGenre(g)}
              >
                {GENRE_META[g].emoji} {GENRE_META[g].label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 360, overflowY: 'auto' }}>
          {visibleDefault.map((p) => (
            <div key={p.id} className="panel-muted">
              <div style={{ display: 'flex', gap: 6, marginBottom: 4 }}>
                <span className="badge badge-yellow">
                  {GENRE_META[p.genre].emoji} {GENRE_META[p.genre].label}
                </span>
                <span className="badge badge-blue">{INTENSITY_META[p.intensity].label}</span>
              </div>
              <div style={{ fontWeight: 800, fontSize: '0.88rem' }}>{p.text}</div>
              <div style={{ fontSize: '0.76rem', color: 'var(--color-ink-muted)', marginTop: 2 }}>
                🍵 ノンアル時：{p.nonAlcoholText}
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
