import React from 'react';
import { ERAS } from './data/eras';
import { GameProvider, useGame } from './state/GameContext';
import { RouletteScreen } from './screens/RouletteScreen';
import { StuxnetScreen } from './screens/StuxnetScreen';
import { WannaCryScreen } from './screens/WannaCryScreen';
import { XzUtilsScreen } from './screens/XzUtilsScreen';
import { DeepWoondScreen } from './screens/DeepWoondScreen';
import { CryptoDownScreen } from './screens/CryptoDownScreen';
import { IntroScreen } from './screens/IntroScreen';
import { OutroScreen } from './screens/OutroScreen';
import { TtyCommandBar } from './components/TtyCommandBar';
import { TerminalOverlay } from './components/TerminalOverlay';
import { EspressoModal } from './components/EspressoModal';
import { CompanionSidebar } from './components/CompanionSidebar';

const ScreenHost: React.FC = () => {
  const { screen, isTransitioning } = useGame();
  const accent = ERAS.find((e) => e.screen === screen)?.accent ?? '#FFB000';

  if (screen === 'intro' || screen === 'outro') {
    return (
      <div
        style={
          {
            position: 'relative',
            minHeight: '100dvh',
            '--screen-accent': accent,
          } as React.CSSProperties
        }
      >
        <main>
          {screen === 'intro' ? <IntroScreen /> : <OutroScreen />}
        </main>
        <div
          className={`crt-cut-layer ${isTransitioning ? 'is-active' : ''}`}
          aria-hidden="true"
        />
      </div>
    );
  }

  return (
    <div
      style={
        {
          position: 'relative',
          minHeight: '100dvh',
          '--screen-accent': accent,
        } as React.CSSProperties
      }
    >
      <main className="stage-main">
        {screen === 'roulette' && <RouletteScreen />}
        {screen === 'stuxnet' && <StuxnetScreen />}
        {screen === 'wannacry' && <WannaCryScreen />}
        {screen === 'xz' && <XzUtilsScreen />}
        {screen === 'deepwoond' && <DeepWoondScreen />}
        {screen === 'cryptodown' && <CryptoDownScreen />}
      </main>

      <CompanionSidebar />
      <TerminalOverlay />
      <EspressoModal />
      <TtyCommandBar />

      <div className="crt-vignette" aria-hidden="true" />
      <div className="crt-scanlines" aria-hidden="true" />
      <div
        className={`crt-cut-layer ${isTransitioning ? 'is-active' : ''}`}
        aria-hidden="true"
      />
    </div>
  );
};

export function App() {
  return (
    <GameProvider>
      <ScreenHost />
    </GameProvider>
  );
}

export default App;
