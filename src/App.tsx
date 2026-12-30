import { useCallback, useEffect, useState } from 'react';
import { TopBar } from './components/TopBar';
import { BOARD_MAPS } from './data/maps';
import type { PromptItem } from './data/prompts';
import { createInitialGameState, gameReducer } from './engine/gameReducer';
import type { GameAction, GameSettings, GameState, SetupPlayerInput } from './engine/types';
import { GamePage } from './pages/GamePage';
import { PromptEditorPage } from './pages/PromptEditorPage';
import { ResultPage } from './pages/ResultPage';
import { SetupPage } from './pages/SetupPage';
import { TitlePage } from './pages/TitlePage';
import { sound } from './utils/sound';
import {
  loadCustomPrompts,
  loadMuted,
  loadSavedGame,
  loadTheme,
  saveCustomPrompts,
  saveGameState,
  saveMuted,
  saveTheme,
  type AppTheme,
} from './utils/storage';

type Screen = 'title' | 'setup' | 'game' | 'result' | 'prompts';

export function App() {
  const [screen, setScreen] = useState<Screen>('title');
  const [returnScreen, setReturnScreen] = useState<Screen>('title');
  const [selectedMapId, setSelectedMapId] = useState<string>(BOARD_MAPS[0].id);

  const [theme, setTheme] = useState<AppTheme>(() => loadTheme());
  const [muted, setMuted] = useState<boolean>(() => loadMuted());
  const [customPrompts, setCustomPrompts] = useState<PromptItem[]>(() => loadCustomPrompts());
  const [gameState, setGameState] = useState<GameState | null>(() => loadSavedGame());

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    sound.setMuted(muted);
    saveMuted(muted);
  }, [muted]);

  useEffect(() => {
    saveGameState(gameState);
  }, [gameState]);

  const handleDispatch = useCallback((action: GameAction) => {
    setGameState((prev) => {
      if (!prev) return prev;
      const next = gameReducer(prev, action);
      if (next.phase === 'finished') {
        setScreen('result');
      }
      return next;
    });
  }, []);

  const handleStartGame = (settings: GameSettings, players: SetupPlayerInput[]) => {
    const initial = createInitialGameState(settings, players);
    setSelectedMapId(settings.mapId);
    setGameState(initial);
    sound.playFanfare();
    setScreen('game');
  };

  const handleSaveCustomPrompts = (next: PromptItem[]) => {
    setCustomPrompts(next);
    saveCustomPrompts(next);
  };

  const handleOpenPrompts = () => {
    if (screen !== 'prompts') {
      setReturnScreen(screen);
    }
    setScreen('prompts');
  };

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'pop' ? 'izakaya' : 'pop'));
  };

  const handleToggleMute = () => {
    setMuted((prev) => !prev);
  };

  return (
    <div className="app-shell">
      <TopBar
        theme={theme}
        muted={muted}
        onToggleTheme={handleToggleTheme}
        onToggleMute={handleToggleMute}
        onGoHome={() => setScreen('title')}
        onOpenPrompts={handleOpenPrompts}
        showPromptButton={screen !== 'prompts'}
      />

      {screen === 'title' && (
        <TitlePage
          selectedMapId={selectedMapId}
          hasSavedGame={Boolean(gameState && gameState.phase !== 'finished')}
          customPromptCount={customPrompts.length}
          onSelectMap={setSelectedMapId}
          onStartNew={() => setScreen('setup')}
          onResumeGame={() => {
            if (gameState) {
              setScreen(gameState.phase === 'finished' ? 'result' : 'game');
            }
          }}
          onOpenPrompts={handleOpenPrompts}
        />
      )}

      {screen === 'setup' && (
        <SetupPage
          initialMapId={selectedMapId}
          onBack={() => setScreen('title')}
          onStartGame={handleStartGame}
        />
      )}

      {screen === 'game' && gameState && (
        <GamePage
          state={gameState}
          customPrompts={customPrompts}
          onDispatch={handleDispatch}
          onFinishEarly={() => {
            sound.playFanfare();
            setGameState((prev) => (prev ? { ...prev, phase: 'finished' } : prev));
            setScreen('result');
          }}
        />
      )}

      {screen === 'result' && gameState && (
        <ResultPage
          players={gameState.players}
          onPlayAgain={() => setScreen('setup')}
          onGoHome={() => setScreen('title')}
        />
      )}

      {screen === 'prompts' && (
        <PromptEditorPage
          customPrompts={customPrompts}
          onSaveCustomPrompts={handleSaveCustomPrompts}
          onBack={() => setScreen(returnScreen)}
        />
      )}
    </div>
  );
}

export default App;
