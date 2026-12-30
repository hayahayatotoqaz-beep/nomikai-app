import { Check, Copy, Receipt } from 'lucide-react';
import { useMemo, useState } from 'react';
import { SPLIT_BILL_PRESETS, type SplitPresetId } from '../../config/gameBalance';
import type { RankedPlayer } from '../../engine/awards';
import {
  calculateSplitBill,
  formatSplitBillShareText,
  type RoundingUnit,
} from '../../engine/splitBill';

interface SplitBillCalculatorProps {
  rankedPlayers: RankedPlayer[];
}

const QUICK_TOTALS = [10000, 15000, 20000, 30000];
const ROUNDING_OPTIONS: Array<{ value: RoundingUnit; label: string }> = [
  { value: 100, label: '100円単位' },
  { value: 500, label: '500円単位' },
  { value: 1, label: '1円単位' },
];

export function SplitBillCalculator({ rankedPlayers }: SplitBillCalculatorProps) {
  const [totalInput, setTotalInput] = useState<string>(String(rankedPlayers.length * 4000));
  const [presetId, setPresetId] = useState<SplitPresetId>('normal');
  const [roundingUnit, setRoundingUnit] = useState<RoundingUnit>(100);
  const [copied, setCopied] = useState(false);

  const numericTotal = Math.max(0, Number(totalInput.replace(/[^0-9]/g, '')) || 0);

  const result = useMemo(
    () =>
      calculateSplitBill({
        totalAmount: numericTotal,
        rankedPlayers,
        presetId,
        roundingUnit,
      }),
    [numericTotal, rankedPlayers, presetId, roundingUnit]
  );

  const handleCopy = async () => {
    const text = formatSplitBillShareText(result);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard API fallback
      window.prompt('以下をコピーして共有してください', text);
    }
  };

  return (
    <section className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <h2 className="section-title" style={{ margin: 0, fontSize: '1.15rem' }}>
          <Receipt size={20} color="var(--color-primary)" />
          最終順位連動・お会計割り勘計算機
        </h2>
        <span style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--color-ink-muted)' }}>
          均等割り目安：{result.equalShare.toLocaleString()}円 / 人
        </span>
      </div>

      {/* 合計金額入力 */}
      <div>
        <label
          htmlFor="input-bill-total"
          style={{ display: 'block', fontWeight: 900, fontSize: '0.88rem', marginBottom: 6 }}
        >
          お会計の合計金額（円）
        </label>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            id="input-bill-total"
            type="number"
            min={0}
            step={100}
            className="text-input"
            style={{ maxWidth: 220, fontSize: '1.15rem' }}
            value={totalInput}
            onChange={(e) => setTotalInput(e.target.value)}
          />
          {QUICK_TOTALS.map((amt) => (
            <button
              key={amt}
              type="button"
              className="btn btn-sm"
              onClick={() => setTotalInput(String(amt))}
            >
              ¥{amt.toLocaleString()}
            </button>
          ))}
        </div>
      </div>

      {/* 傾斜プリセット */}
      <div>
        <div style={{ fontWeight: 900, fontSize: '0.88rem', marginBottom: 6 }}>
          順位による傾斜の強さ
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {SPLIT_BILL_PRESETS.map((preset) => (
            <button
              key={preset.id}
              id={`btn-split-preset-${preset.id}`}
              type="button"
              className={`chip ${presetId === preset.id ? 'chip-active' : ''}`}
              onClick={() => setPresetId(preset.id)}
              title={preset.description}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <div style={{ fontSize: '0.78rem', color: 'var(--color-ink-muted)', marginTop: 4 }}>
          {SPLIT_BILL_PRESETS.find((p) => p.id === presetId)?.description}
        </div>
      </div>

      {/* 丸め単位 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span style={{ fontWeight: 900, fontSize: '0.84rem' }}>丸め単位：</span>
        {ROUNDING_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            className={`chip ${roundingUnit === opt.value ? 'chip-active' : ''}`}
            onClick={() => setRoundingUnit(opt.value)}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* 計算結果一覧 */}
      <div className="split-table">
        {result.rows.map((row) => (
          <div key={row.playerId} className="split-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span
                className="badge badge-yellow"
                style={{ minWidth: 44, justifyContent: 'center', fontSize: '0.85rem' }}
              >
                {row.rank}位
              </span>
              <div>
                <div style={{ fontWeight: 900 }}>
                  {row.emoji} {row.playerName}
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--color-ink-muted)' }}>
                  最終 {row.points.toLocaleString()}pt
                  {row.isRemainderAdjusted && ' ・端数調整'}
                </div>
              </div>
            </div>

            <div style={{ textAlign: 'right' }}>
              <div className="display-heading" style={{ fontSize: '1.25rem' }}>
                ¥{row.amount.toLocaleString()}
              </div>
              <div
                style={{ fontSize: '0.78rem' }}
                className={
                  row.diffFromEqual < 0
                    ? 'diff-save'
                    : row.diffFromEqual > 0
                      ? 'diff-extra'
                      : ''
                }
              >
                {row.diffFromEqual < 0
                  ? `均等比 ${row.diffFromEqual.toLocaleString()}円 お得！`
                  : row.diffFromEqual > 0
                    ? `均等比 +${row.diffFromEqual.toLocaleString()}円`
                    : '均等と同額'}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
          paddingTop: 6,
          borderTop: '2px dashed var(--color-border-soft)',
        }}
      >
        <div style={{ fontWeight: 900, fontSize: '0.92rem' }}>
          合計チェック：¥{result.sumCheck.toLocaleString()}（ピッタリ一致！）
        </div>
        <button
          id="btn-copy-split-bill"
          type="button"
          className="btn btn-secondary"
          onClick={handleCopy}
        >
          {copied ? <Check size={17} /> : <Copy size={17} />}
          {copied ? 'コピーしました！' : 'LINE共有用にコピー'}
        </button>
      </div>
    </section>
  );
}
