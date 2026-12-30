import type { PromptItem } from '../data/prompts';
import type { GameState } from '../engine/types';

const KEYS = {
  CUSTOM_PROMPTS: 'nomitetsu_custom_prompts_v1',
  SAVED_GAME: 'nomitetsu_saved_game_v2',
  THEME: 'nomitetsu_theme_v1',
  MUTED: 'nomitetsu_muted_v1',
} as const;

export type AppTheme = 'pop' | 'izakaya';

export function loadCustomPrompts(): PromptItem[] {
  try {
    const raw = localStorage.getItem(KEYS.CUSTOM_PROMPTS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomPrompts(prompts: PromptItem[]): void {
  try {
    localStorage.setItem(KEYS.CUSTOM_PROMPTS, JSON.stringify(prompts));
  } catch {
    // ignore storage quota errors
  }
}

export function loadSavedGame(): GameState | null {
  try {
    const raw = localStorage.getItem(KEYS.SAVED_GAME);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (
      !parsed ||
      !Array.isArray(parsed.players) ||
      parsed.players.length < 2 ||
      typeof parsed.remainingSteps !== 'number'
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveGameState(state: GameState | null): void {
  try {
    if (!state) {
      localStorage.removeItem(KEYS.SAVED_GAME);
    } else {
      localStorage.setItem(KEYS.SAVED_GAME, JSON.stringify(state));
    }
  } catch {
    // ignore
  }
}

export function loadTheme(): AppTheme {
  try {
    const val = localStorage.getItem(KEYS.THEME);
    return val === 'izakaya' ? 'izakaya' : 'pop';
  } catch {
    return 'pop';
  }
}

export function saveTheme(theme: AppTheme): void {
  try {
    localStorage.setItem(KEYS.THEME, theme);
  } catch {
    // ignore
  }
}

export function loadMuted(): boolean {
  try {
    return localStorage.getItem(KEYS.MUTED) === 'true';
  } catch {
    return false;
  }
}

export function saveMuted(muted: boolean): void {
  try {
    localStorage.setItem(KEYS.MUTED, String(muted));
  } catch {
    // ignore
  }
}
