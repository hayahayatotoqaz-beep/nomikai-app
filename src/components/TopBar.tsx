import { Moon, SlidersHorizontal, Sun, TrainFront, Volume2, VolumeX } from 'lucide-react';
import { APP_CONFIG } from '../config/gameBalance';
import type { AppTheme } from '../utils/storage';

interface TopBarProps {
  theme: AppTheme;
  muted: boolean;
  onToggleTheme: () => void;
  onToggleMute: () => void;
  onGoHome: () => void;
  onOpenPrompts: () => void;
  showPromptButton?: boolean;
}

export function TopBar({
  theme,
  muted,
  onToggleTheme,
  onToggleMute,
  onGoHome,
  onOpenPrompts,
  showPromptButton = true,
}: TopBarProps) {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <button
          id="nav-brand-home"
          type="button"
          className="brand-btn"
          onClick={onGoHome}
          title="タイトル画面へ戻る"
        >
          <TrainFront size={26} color="var(--color-primary)" strokeWidth={2.6} />
          <span className="brand-title">{APP_CONFIG.title}</span>
          <span className="brand-sub">{APP_CONFIG.subtitle}</span>
        </button>

        <div className="topbar-actions">
          {showPromptButton && (
            <button
              id="nav-open-prompts"
              type="button"
              className="icon-btn"
              onClick={onOpenPrompts}
            >
              <SlidersHorizontal size={15} />
              <span>お題編集</span>
            </button>
          )}

          <button
            id="nav-toggle-theme"
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            title="テーマを切り替え"
          >
            {theme === 'pop' ? <Moon size={15} /> : <Sun size={15} />}
            <span>{theme === 'pop' ? '夜居酒屋' : '昼ポップ'}</span>
          </button>

          <button
            id="nav-toggle-mute"
            type="button"
            className="icon-btn"
            onClick={onToggleMute}
            title="効果音のオン・オフ"
          >
            {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            <span>{muted ? '消音' : 'SEオン'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
