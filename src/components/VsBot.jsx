import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../hooks/useAuth.jsx';
import { validateRules } from '../utils/dailyChallenge.js';
import {
  generateMatchRules, simulateSeries, gameBoxScore,
  generateBotRoster, getBotName,
} from '../utils/onlineMatch.js';
import styles from './OnlineMatch.module.css';
import MatchDraft from './MatchDraft.jsx';
import SimIntro from './SimIntro.jsx';

const DRAFT_SECONDS = 180;
const CONFETTI_COLORS = ['#e31837','#fbbf24','#22c55e','#3b82f6','#a855f7','#f97316'];
const DIFFICULTIES = [
  { key: 'easy',   emoji: '😎', label: 'Easy',   sub: 'OVR 75–85' },
  { key: 'medium', emoji: '🏈', label: 'Medium', sub: 'OVR 82–93' },
  { key: 'hard',   emoji: '🔥', label: 'Hard',   sub: 'OVR 89–99' },
];

export default function VsBot({ onBack }) {
  const { profile } = useAuth();
  const username = profile?.username ?? 'You';

  const [phase,       setPhase]       = useState('setup');   // setup|drafting|simulating|complete
  const [difficulty,  setDifficulty]  = useState(null);
  const [matchId]                     = useState(() => crypto.randomUUID());
  const [rules,       setRules]       = useState([]);
  const [botName,     setBotName]     = useState('');
  const [roster,      setRoster]      = useState({});
  const [timeLeft,    setTimeLeft]    = useState(DRAFT_SECONDS);
  const [series,      setSeries]      = useState(null);
  const [revealIdx,   setRevealIdx]   = useState(0);
  const [isWinner,    setIsWinner]    = useState(null);
  const [botRoster,   setBotRoster]   = useState(null);
  const [selectedGame,setSelectedGame]= useState(null);
  const [introShown,  setIntroShown]  = useState(false);

  const timerRef = useRef(null);

  // ── Start draft after difficulty chosen ──────────────────────────────────────
  function chooseDifficulty(diff) {
    setDifficulty(diff);
    const seed    = matchId.charCodeAt(0) + matchId.charCodeAt(1);
    const r       = generateMatchRules(matchId);
    const bName   = getBotName(seed);
    const bRoster = generateBotRoster(seed, diff);
    setRules(r);
    setBotName(bName);
    setBotRoster(bRoster);
    setPhase('drafting');
  }

  // ── Draft countdown ───────────────────────────────────────────────────────────
  useEffect(() => {
    if (phase !== 'drafting') return;
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          clearInterval(timerRef.current);
          setPhase(p => { if (p === 'drafting') { runSimulation(); return 'simulating'; } return p; });
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Reveal sequence ───────────────────────────────────────────────────────────
  useEffect(() => {
    if (phase !== 'simulating' || !series?.games || !introShown) return;
    if (revealIdx >= series.games.length) {
      const t = setTimeout(() => setPhase('complete'), 1400);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setRevealIdx(i => i + 1), 5000);
    return () => clearTimeout(t);
  }, [phase, revealIdx, series, introShown]);

  // ── Run simulation ────────────────────────────────────────────────────────────
  function runSimulation(currentRoster) {
    const myR = currentRoster ?? roster;
    const sd  = simulateSeries(myR, botRoster, matchId);
    setSeries(sd);
    setIsWinner(sd.seriesWinner === 1);
    setRevealIdx(0);
    setIntroShown(false);
    setPhase('simulating');
  }

  const handleReady = useCallback(() => {
    clearInterval(timerRef.current);
    runSimulation(roster);
  }, [roster, botRoster, matchId]); // eslint-disable-line react-hooks/exhaustive-deps

  const validated = rules.length ? validateRules(roster, rules) : [];

  // ── Phases ───────────────────────────────────────────────────────────────────

  if (phase === 'setup') {
    return (
      <div className={styles.screen}>
        <div className={styles.card}>
          <button className={styles.backBtn} onClick={onBack}>← Back</button>
          <div className={styles.setupWrap}>
            <div className={styles.setupTitle}>🤖 vs Bot</div>
            <div className={styles.setupSub}>Build your team, beat the computer.</div>
            <div className={styles.diffGrid}>
              {DIFFICULTIES.map(d => (
                <button key={d.key} className={styles.diffBtn} onClick={() => chooseDifficulty(d.key)}>
                  <span className={styles.diffEmoji}>{d.emoji}</span>
                  <span className={styles.diffLabel}>{d.label}</span>
                  <span className={styles.diffSub}>{d.sub}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'drafting') {
    return (
      <MatchDraft
        roster={roster}
        setRoster={setRoster}
        rules={rules}
        validated={validated}
        timeLeft={timeLeft}
        timerUrgent={timeLeft <= 30 && timeLeft > 0}
        username={username}
        opponentName={botName}
        isWaiting={false}
        onReady={handleReady}
        onQuit={onBack}
      />
    );
  }

  if (phase === 'simulating' && series) {
    if (!introShown) {
      return (
        <SimIntro
          myRoster={roster}
          oppRoster={botRoster}
          username={username}
          opponentName={botName}
          onDone={() => setIntroShown(true)}
        />
      );
    }

    const myWins  = series.wins1;
    const oppWins = series.wins2;
    return (
      <div className={styles.screen}>
        <button className={styles.backBtn} style={{ alignSelf:'flex-start', margin:'18px 0 0 20px' }} onClick={onBack}>← Home</button>
        <div className={styles.seriesCard}>
          <div className={styles.seriesTitle}>SERIES — BEST OF 7</div>
          <div className={styles.seriesRecord}>
            <span className={styles.seriesMe}>{username} <strong>{myWins}</strong></span>
            <span className={styles.seriesDash}>—</span>
            <span className={styles.seriesOpp}><strong>{oppWins}</strong> {botName}</span>
          </div>
          <div className={styles.gamesList}>
            {series.games.slice(0, revealIdx).map((g, i) => {
              const iWon = g.score1 > g.score2;
              return (
                <div key={i} className={`${styles.gameRow} ${styles.gameReveal}`}>
                  <span className={styles.gameNum}>Game {g.gameNum}</span>
                  <span className={`${styles.gameResult} ${iWon ? styles.win : styles.loss}`}>{iWon ? 'W' : 'L'}</span>
                  <span className={styles.gameScore}>{g.score1} – {g.score2}</span>
                  <span className={styles.homeAway}>{g.homeIsP1 ? '🏠' : '✈️'}</span>
                </div>
              );
            })}
            {revealIdx < series.games.length && (
              <div className={styles.simulatingRow}>
                <div className={styles.simDot} />
                <span className={styles.simulatingText}>Simulating Game {revealIdx + 1}…</span>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'complete') {
    return (
      <div className={styles.screen}>
        {isWinner && (
          <div className={styles.confettiWrap}>
            {Array.from({ length: 24 }).map((_, i) => (
              <div key={i} className={styles.confettiPiece} style={{
                left: `${(i / 24) * 100}%`,
                animationDelay: `${(i * 0.11) % 1.6}s`,
                background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
              }} />
            ))}
          </div>
        )}
        <div className={styles.resultCard}>
          <div className={`${styles.resultBig} ${isWinner ? styles.resultWin : styles.resultLoss}`}>
            {isWinner ? '🏆 YOU WIN!' : '💔 You Lose'}
          </div>
          <div className={styles.finalRecord}>{series?.wins1} – {series?.wins2}</div>
          <div className={styles.coinsEarned}>vs {botName} ({difficulty})</div>
          <div className={styles.vsResult}>{DIFFICULTIES.find(d => d.key === difficulty)?.emoji} {difficulty} difficulty</div>

          <div className={styles.gameBreakdown}>
            <div className={styles.breakdownTitle}>TAP A GAME FOR STATS</div>
            {series?.games?.map((g, i) => {
              const iWon = g.score1 > g.score2;
              return (
                <button key={i} className={styles.breakdownRow} onClick={() => setSelectedGame(g)}>
                  <span className={styles.gameNum}>Game {g.gameNum}</span>
                  <span className={`${styles.gameResult} ${iWon ? styles.win : styles.loss}`}>{iWon ? 'W' : 'L'}</span>
                  <span className={styles.gameScore}>{g.score1} – {g.score2}</span>
                  <span className={styles.breakdownChevron}>›</span>
                </button>
              );
            })}
          </div>

          <button className={styles.doneBtn} onClick={onBack}>Back to Home</button>
        </div>

        {selectedGame && (
          <div className={styles.pickerOverlay} onClick={() => setSelectedGame(null)}>
            <div className={styles.boxSheet} onClick={e => e.stopPropagation()}>
              <div className={styles.boxHeader}>
                <span>Game {selectedGame.gameNum} Box Score</span>
                <button className={styles.pickerClose} onClick={() => setSelectedGame(null)}>✕</button>
              </div>
              <div className={styles.boxScores}>
                {[
                  { label: username, r: roster,    py: 'passYds1', ry: 'rushYds1', td: 'tds1' },
                  { label: botName,  r: botRoster,  py: 'passYds2', ry: 'rushYds2', td: 'tds2' },
                ].map(({ label, r, py, ry, td }) => {
                  const box = gameBoxScore(r, { passYds: selectedGame[py], rushYds: selectedGame[ry], tds: selectedGame[td] }, selectedGame.gameNum);
                  return (
                    <div key={label} className={styles.boxTeam}>
                      <div className={styles.boxTeamName}>{label}</div>
                      {box.map((row, j) => (
                        <div key={j} className={styles.boxRow}>
                          <div className={styles.boxPlayerInfo}>
                            <span className={`pos-chip pos-${row.pos.toLowerCase()}`}>{row.pos}</span>
                            <span className={styles.boxName}>{row.name}</span>
                            <span className={styles.boxOvr}>{row.overall}</span>
                          </div>
                          <div className={styles.boxStatPills}>
                            {Object.entries(row.stats).map(([k, v]) => (
                              <span key={k} className={styles.boxPill}>
                                <span className={styles.boxPillLabel}>{k}</span>
                                <span className={styles.boxPillVal}>{v}</span>
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return null;
}
