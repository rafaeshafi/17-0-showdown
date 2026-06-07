import { useState } from 'react';
import Landing from './components/Landing.jsx';
import Setup from './components/Setup.jsx';
import Draft from './components/Draft.jsx';
import Results from './components/Results.jsx';
import Playoffs from './components/Playoffs.jsx';
import { getSlotsForMode } from './data/schemes.js';

function emptyRoster(slots) {
  return Object.fromEntries(slots.map(s => [s.id, null]));
}

export default function App() {
  const [screen, setScreen]       = useState('landing');
  const [config, setConfig]       = useState({ mode: 'casual', showRatings: true });
  const [slots, setSlots]         = useState(getSlotsForMode('casual'));
  const [roster, setRoster]       = useState(emptyRoster(getSlotsForMode('casual')));
  const [rerollsLeft, setRerollsLeft] = useState(1);
  const [results, setResults]     = useState(null);

  function startGame(cfg) {
    setConfig(cfg);
    const newSlots = getSlotsForMode(cfg.mode);
    setSlots(newSlots);
    setRoster(emptyRoster(newSlots));
    setRerollsLeft(1);
    setResults(null);
    setScreen('draft');
  }

  function finishDraft(finalRoster, seasonResults) {
    setRoster(finalRoster);
    setResults(seasonResults);
    setScreen('results');
  }

  function goToPlayoffs() { setScreen('playoffs'); }

  function restart() {
    setScreen('landing');
    setResults(null);
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      {screen === 'landing' && <Landing onStart={() => setScreen('setup')} />}
      {screen === 'setup'   && <Setup onBack={() => setScreen('landing')} onStart={startGame} />}
      {screen === 'draft'   && (
        <Draft
          config={config}
          slots={slots}
          roster={roster}
          setRoster={setRoster}
          rerollsLeft={rerollsLeft}
          setRerollsLeft={setRerollsLeft}
          onFinish={finishDraft}
        />
      )}
      {screen === 'results' && (
        <Results results={results} roster={roster} slots={slots} config={config} onRestart={restart} onGoToPlayoffs={goToPlayoffs} />
      )}
      {screen === 'playoffs' && results && (
        <Playoffs results={results} roster={roster} slots={slots} onRestart={restart} />
      )}
    </div>
  );
}
