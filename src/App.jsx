import { useState, useEffect, useRef, Component } from 'react';
import Landing from './components/Landing.jsx';
import Setup from './components/Setup.jsx';
import Draft from './components/Draft.jsx';
import Results from './components/Results.jsx';
import Playoffs from './components/Playoffs.jsx';
import SavedTeams from './components/SavedTeams.jsx';
import Stats from './components/Stats.jsx';
import Leaderboard from './components/Leaderboard.jsx';
import { getSlotsForMode } from './data/schemes.js';
import { trackPlay, subscribePresence } from './utils/analytics.js';
import landingStyles from './components/Landing.module.css';
import { AuthProvider } from './hooks/useAuth.jsx';
import AuthScreen from './components/AuthScreen.jsx';
import Profile from './components/Profile.jsx';

/** Catches JS errors anywhere in the tree — prevents the black-screen crash */
class ErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { crashed: false }; }
  static getDerivedStateFromError() { return { crashed: true }; }
  render() {
    if (this.state.crashed) {
      return (
        <div style={{ minHeight: '100vh', background: '#0d1117', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#f0f6fc', gap: 16 }}>
          <div style={{ fontSize: 48 }}>🏈</div>
          <div style={{ fontSize: 20, fontWeight: 900 }}>Something went wrong</div>
          <button onClick={() => window.location.href = '/'} style={{ marginTop: 8, background: '#e31837', color: '#fff', border: 'none', borderRadius: 100, padding: '10px 24px', fontWeight: 700, cursor: 'pointer' }}>
            Back to Home
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const YT_ID = 'LGIiTQpdzCU';
// Screens that keep the video background alive
const VIDEO_SCREENS = new Set(['landing', 'stats', 'saved-teams', 'leaderboard', 'auth', 'profile']);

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
  const [liveCount, setLiveCount] = useState(null);
  const channelRef = useRef(null);
  const [authReturnScreen, setAuthReturnScreen] = useState(null);
  const [profileUsername,  setProfileUsername]  = useState(null);

  // Track presence for the whole session — counts everyone with the tab open
  useEffect(() => {
    channelRef.current = subscribePresence(setLiveCount);
    return () => { channelRef.current?.unsubscribe?.(); };
  }, []);

  function startGame(cfg) {
    setConfig(cfg);
    const newSlots = getSlotsForMode(cfg.mode);
    setSlots(newSlots);
    setRoster(emptyRoster(newSlots));
    setRerollsLeft(1);
    setResults(null);
    setScreen('draft');
    trackPlay(); // fire-and-forget analytics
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

  /** Navigate to AuthScreen, then return to `returnTo` screen on success */
  function goToAuth(returnTo = 'landing', returnLabel = '') {
    setAuthReturnScreen({ screen: returnTo, label: returnLabel });
    setScreen('auth');
  }

  function onAuthSuccess() {
    const back = authReturnScreen?.screen ?? 'landing';
    setAuthReturnScreen(null);
    setScreen(back);
  }

  /** Open a user's public profile */
  function goToProfile(username) {
    setProfileUsername(username);
    setScreen('profile');
  }

  return (
    <ErrorBoundary>
    <AuthProvider>
    <div style={{ minHeight: '100vh' }}>
      {/* ── Persistent video background — stays mounted across landing/stats/saved-teams/leaderboard ── */}
      {VIDEO_SCREENS.has(screen) && (
        <div className={landingStyles.videoBg}>
          <iframe
            className={landingStyles.videoFrame}
            src={`https://www.youtube.com/embed/${YT_ID}?autoplay=1&mute=1&loop=1&playlist=${YT_ID}&controls=0&showinfo=0&rel=0&modestbranding=1&playsinline=1&disablekb=1&iv_load_policy=3&start=35`}
            title="background"
            allow="autoplay; encrypted-media"
            allowFullScreen={false}
            tabIndex={-1}
            aria-hidden="true"
          />
          {/* Base vignette */}
          <div className={landingStyles.videoOverlay} />
          {/* Extra darkening for sub-screens so text stays readable */}
          {screen !== 'landing' && (
            <div style={{ position: 'absolute', inset: 0, background: 'rgba(8,9,14,0.78)' }} />
          )}
        </div>
      )}

      {screen === 'landing' && (
        <Landing
          onStart={() => setScreen('setup')}
          onSavedTeams={() => setScreen('saved-teams')}
          onStats={() => setScreen('stats')}
          onLeaderboard={() => setScreen('leaderboard')}
          onProfile={goToProfile}
          onSignIn={() => goToAuth('landing', 'access your profile')}
        />
      )}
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
        <Results
          results={results}
          roster={roster}
          slots={slots}
          config={config}
          onRestart={restart}
          onGoToPlayoffs={goToPlayoffs}
          onAuth={(label) => goToAuth('results', label)}
        />
      )}
      {screen === 'playoffs' && results && (
        <Playoffs results={results} roster={roster} slots={slots} config={config} onRestart={restart} onAuth={(label) => goToAuth('playoffs', label)} />
      )}
      {screen === 'saved-teams' && <SavedTeams onBack={() => setScreen('landing')} />}
      {screen === 'stats'       && <Stats onBack={() => setScreen('landing')} liveCount={liveCount} />}
      {screen === 'leaderboard' && <Leaderboard onBack={() => setScreen('landing')} onProfile={goToProfile} />}
      {screen === 'auth' && (
        <AuthScreen
          returnLabel={authReturnScreen?.label ?? ''}
          onSuccess={onAuthSuccess}
          onBack={() => setScreen(authReturnScreen?.screen ?? 'landing')}
        />
      )}
      {screen === 'profile' && (
        <Profile
          username={profileUsername}
          onBack={() => setScreen('leaderboard')}
          onAuth={(returnLabel) => goToAuth('profile', returnLabel)}
        />
      )}
    </div>
    </AuthProvider>
    </ErrorBoundary>
  );
}
