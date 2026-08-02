import { useState, useEffect, useRef, Component } from 'react';
import Landing from './components/Landing.jsx';
import DailyChallenge from './components/DailyChallenge.jsx';
import SBCBuilder from './components/SBCBuilder.jsx';
import Setup from './components/Setup.jsx';
import Draft from './components/Draft.jsx';
import Results from './components/Results.jsx';
import Playoffs from './components/Playoffs.jsx';
import SavedTeams from './components/SavedTeams.jsx';
import Stats from './components/Stats.jsx';
import Leaderboard from './components/Leaderboard.jsx';
import { getSlotsForMode } from './data/schemes.js';
import { trackPlay, subscribePresence, recordChallengeCompletion } from './utils/analytics.js';
import landingStyles from './components/Landing.module.css';
import { AuthProvider } from './hooks/useAuth.jsx';
import AuthScreen from './components/AuthScreen.jsx';
import Profile from './components/Profile.jsx';
import OnlineMatch from './components/OnlineMatch.jsx';
import VsBot from './components/VsBot.jsx';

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
const VIDEO_SCREENS = new Set(['landing', 'stats', 'saved-teams', 'leaderboard', 'auth', 'profile', 'daily-challenge']);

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
  const [authReturnScreen,  setAuthReturnScreen]  = useState(null);
  const [profileUsername,   setProfileUsername]   = useState(null);
  const [activeChallenge,   setActiveChallenge]   = useState(null); // { dateKey, rules, reward }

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

  /** Start the Daily Champs Challenge draft */
  function startDailyChallenge(challenge) {
    setActiveChallenge(challenge);
    const cfg = { mode: 'casual', eras: ['all'], showRatings: true };
    setConfig(cfg);
    const newSlots = getSlotsForMode('casual');
    setSlots(newSlots);
    setRoster(emptyRoster(newSlots));
    setRerollsLeft(1);
    setResults(null);
    setScreen('daily-draft');
    trackPlay();
  }

  /** Called by Playoffs when the user wins the Super Bowl in a daily challenge run */
  async function handleDailyChampion(user) {
    if (!activeChallenge || !user) return;
    await recordChallengeCompletion(user.id, activeChallenge.dateKey, activeChallenge.reward);
  }

  function finishDraft(finalRoster, seasonResults) {
    setRoster(finalRoster);
    setResults(seasonResults);
    setScreen('results');
  }

  function goToPlayoffs() {
    setScreen(activeChallenge ? 'daily-playoffs' : 'playoffs');
  }

  function restart() {
    setScreen('landing');
    setResults(null);
    setActiveChallenge(null);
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

  function goToOnlineMatch() { setScreen('online-match'); }
  function goToVsBot()      { setScreen('vs-bot'); }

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
          onDailyChallenge={() => setScreen('daily-challenge')}
          onOnlineMatch={goToOnlineMatch}
          onVsBot={goToVsBot}
        />
      )}
      {screen === 'daily-challenge' && (
        <DailyChallenge
          onStart={startDailyChallenge}
          onBack={() => setScreen('landing')}
          onSignIn={() => goToAuth('daily-challenge', 'earn coins from the Daily Champs Challenge')}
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
      {screen === 'daily-draft' && activeChallenge && (
        <SBCBuilder
          slots={getSlotsForMode('casual')}
          challengeRules={activeChallenge.rules}
          onFinish={finishDraft}
          onReset={() => setScreen('daily-challenge')}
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
          isChallenge={!!activeChallenge}
          challengeDate={activeChallenge?.dateKey}
        />
      )}
      {screen === 'playoffs' && results && (
        <Playoffs results={results} roster={roster} slots={slots} config={config} onRestart={restart} onAuth={(label) => goToAuth('playoffs', label)} />
      )}
      {screen === 'daily-playoffs' && results && activeChallenge && (
        <Playoffs
          results={results}
          roster={roster}
          slots={slots}
          config={config}
          onRestart={restart}
          onChampion={(u) => handleDailyChampion(u)}
          isChallenge
          challengeDate={activeChallenge.dateKey}
        />
      )}
      {screen === 'online-match' && (
        <OnlineMatch onBack={() => setScreen('landing')} liveCount={liveCount} />
      )}
      {screen === 'vs-bot' && (
        <VsBot onBack={() => setScreen('landing')} />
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
