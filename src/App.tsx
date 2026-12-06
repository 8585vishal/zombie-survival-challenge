import React, { Component, ErrorInfo, ReactNode, Suspense, lazy, useEffect, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { GameWorld } from './components/game/GameWorld';
import { GameHUD } from './components/ui/GameHUD';
import { LoadingScreen } from './components/ui/LoadingScreen';
import { MainMenu } from './components/ui/MainMenu';
import { useGameStore } from './store/useGameStore';

// Lazy-load secondary modal routes cleanly to minimize initial boot JS bundle
const CharacterSelect = lazy(() =>
  import('./components/ui/CharacterSelect').then((m) => ({ default: m.CharacterSelect }))
);
const InventoryModal = lazy(() =>
  import('./components/ui/InventoryModal').then((m) => ({ default: m.InventoryModal }))
);
const MissionsModal = lazy(() =>
  import('./components/ui/MissionsModal').then((m) => ({ default: m.MissionsModal }))
);
const PauseMenu = lazy(() =>
  import('./components/ui/Overlays').then((m) => ({ default: m.PauseMenu }))
);
const SettingsModal = lazy(() =>
  import('./components/ui/Overlays').then((m) => ({ default: m.SettingsModal }))
);
const HowToPlayModal = lazy(() =>
  import('./components/ui/Overlays').then((m) => ({ default: m.HowToPlayModal }))
);
const CreditsModal = lazy(() =>
  import('./components/ui/Overlays').then((m) => ({ default: m.CreditsModal }))
);
const GameOverModal = lazy(() =>
  import('./components/ui/Overlays').then((m) => ({ default: m.GameOverModal }))
);
const VictoryModal = lazy(() =>
  import('./components/ui/Overlays').then((m) => ({ default: m.VictoryModal }))
);

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) {
      console.error('Game ErrorBoundary:', error, info);
    }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 bg-zinc-950 text-zinc-100 flex flex-col items-center justify-center p-6 text-center space-y-4">
          <h1 className="font-display text-3xl text-red-500 font-bold uppercase">
            Display Recovery Needed
          </h1>
          <p className="text-sm text-zinc-400 max-w-md">
            An unexpected rendering issue occurred. Your saved progress remains safely stored in browser storage.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-semibold"
          >
            Reload Game
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function App() {
  const screen = useGameStore((s) => s.screen);
  const [engineReady, setEngineReady] = useState(false);

  useEffect(() => {
    const syncViewportAnchor = () => {
      try {
        window.scrollTo(0, 0);
      } catch {
        // Ignore
      }
      if (document.visibilityState === 'visible') {
        soundEngine.resumeAudio();
      }
    };

    syncViewportAnchor();
    const t1 = window.setTimeout(syncViewportAnchor, 120);
    const t2 = window.setTimeout(syncViewportAnchor, 360);

    window.addEventListener('pageshow', syncViewportAnchor);
    window.addEventListener('orientationchange', syncViewportAnchor);
    document.addEventListener('visibilitychange', syncViewportAnchor);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener('pageshow', syncViewportAnchor);
      window.removeEventListener('orientationchange', syncViewportAnchor);
      document.removeEventListener('visibilitychange', syncViewportAnchor);
    };
  }, []);

  if (!engineReady) {
    return (
      <ErrorBoundary>
        <LoadingScreen onReady={() => setEngineReady(true)} />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <div className="fixed inset-0 w-full h-full overflow-hidden bg-zinc-950">
        <GameWorld />

        {screen === 'menu' && <MainMenu />}
        {screen === 'playing' && <GameHUD />}

        <Suspense fallback={null}>
          {screen === 'character' && <CharacterSelect />}
          {screen === 'paused' && (
            <>
              <GameHUD />
              <PauseMenu />
            </>
          )}
          {screen === 'inventory' && (
            <>
              <GameHUD />
              <InventoryModal />
            </>
          )}
          {screen === 'missions' && (
            <>
              <GameHUD />
              <MissionsModal />
            </>
          )}
          {screen === 'settings' && <SettingsModal />}
          {screen === 'howto' && <HowToPlayModal />}
          {screen === 'credits' && <CreditsModal />}
          {screen === 'gameover' && <GameOverModal />}
          {screen === 'victory' && <VictoryModal />}
        </Suspense>
      </div>
    </ErrorBoundary>
  );
}

export default App;
