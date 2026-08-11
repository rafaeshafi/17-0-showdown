import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../hooks/useAuth.jsx';
import { validateRules } from '../utils/dailyChallenge.js';
import { supabase } from '../utils/supabase.js';
import {
  joinQueue, leaveQueue, tryMatch, pollForMatch,
  subscribeMatch, submitRoster, startSimulation,
  finalizeMatch, forfeitMatch, simulateSeries, gameBoxScore,
} from '../utils/onlineMatch.js';
import styles from './OnlineMatch.module.css';
import MatchDraft from './MatchDraft.jsx';
import SimIntro from './SimIntro.jsx';

const DRAFT_SECONDS = 180;
const CONFETTI_COLORS = ['#e31837','#fbbf24','#22c55e','#3b82f6','#a855f7','#f97316'];

export default function OnlineMatch({ onBack, liveCount }) {
  const { user, profile } = useAuth();
  const [phase,       setPhase]       = useState('searching');
  const [match,       setMatch]       = useState(null);
  const [myNum,       setMyNum]       = useState(null);
  const [roster,      setRoster]      = useState({});
  const [timeLeft,    setTimeLeft]    = useState(DRAFT_SECONDS);
  const [series,      setSeries]      = useState(null);
  const [revealIdx,   setRevealIdx]   = useState(0);
  const [isWinner,    setIsWinner]    = useState(null);
  const [opponentName,setOpponentName]= useState('Opponent');
  const [queueCount,  setQueueCount]  = useState(null);
  const [selectedGame,setSelectedGame]= useState(null);
  const [introShown,  setIntroShown]  = useState(false);

  const timerRef    = useRef(null);
  const pollRef     = useRef(null);
  const channelRef  = useRef(null);
  const finalizedRef= useRef(false); // guard against double-finalize in Strict Mode

  const userId   = user?.id;
  const username = profile?.username ?? user?.email?.split('@')[0] ?? 'Anonymous';

  // ── Matchmaking ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!userId) return;
    joinQueue(userId, username);
    pollRef.current = setInterval(async () => {
      if (supabase) {
        supabase.from('matchmaking_queue')
          .select('*', { count: 'exact', head: true })
          .then(({ count }) => setQueueCount(count ?? 0));
      }
      let found = await tryMatch(userId, username);
      if (!found) found = await pollForMatch(userId);
      if (found) {
        clearInterval(pollRef.current);
        setMatch(found.match);
        setMyNum(found.myNum);
        const opp = found.myNum === 1
          ? found.match.player2_username
          : found.match.player1_username;
        setOpponentName(opp ?? 'Opponent');
        setPhase('drafting');
      }
    }, 2000);
    return () => { clearInterval(pollRef.current); leaveQueue(userId); };
  }, [userId]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Draft countdown ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (phase !== 'drafting') return;
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          clearInterval(timerRef.current);
          setPhase(p => {
            if (p === 'drafting') {
              setRoster(r => { doSubmitRoster(r); return r; });
              return 'waiting';
            }
            return p;
          });
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Match subscription ───────────────────────────────────────────────────────
  useEffect(() => {
    if (!match?.id || !myNum) return;
    channelRef.current = subscribeMatch(match.id, async (updated) => {
      setMatch(updated);
      const bothReady = updated.player1_ready && updated.player2_ready;
      if (bothReady && myNum === 1 && updated.status !== 'simulating' && updated.status !== 'complete') {
        if (finalizedRef.current) return;
        finalizedRef.current = true;
        await startSimulation(match.id);
        const r1 = updated.player1_roster || {};
        const r2 = updated.player2_roster || {};
        const sd = simulateSeries(r1, r2, match.id);
        setSeries(sd);
        const winnerId = sd.seriesWinner === 1 ? match.player1_id : match.player2_id;
        const loserId  = sd.seriesWinner === 1 ? match.player2_id : match.player1_id;
        await finalizeMatch(match.id, winnerId, loserId, sd);
        setIsWinner(sd.seriesWinner === 1);
        setRevealIdx(0);
        setIntroShown(false);
        setPhase('simulating');
      }
      if (updated.status === 'complete' && updated.series_results && myNum === 2) {
        setSeries(updated.series_results);
        setIsWinner(updated.winner_id === userId);
        setRevealIdx(0);
        setIntroShown(false);
        setPhase('simulating');
      }

      // Opponent forfeited — skip series, show result immediately
      if (updated.status === 'forfeited') {
        setIsWinner(updated.winner_id === userId);
        setSeries(null);
        setPhase('complete');
      }
    });
    return () => { channelRef.current?.unsubscribe?.(); };
  }, [match?.id, myNum, userId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Fallback REST poll: catches missed Realtime events during waiting/simulating
  useEffect(() => {
    if (!match?.id || !supabase || phase === 'complete' || phase === 'searching' || phase === 'drafting') return;
    const t = setInterval(async () => {
      const { data } = await supabase.from('online_matches').select('*').eq('id', match.id).single();
      if (!data) return;
      if (data.status === 'forfeited' && phase !== 'complete') {
        setIsWinner(data.winner_id === userId);
        setSeries(null);
        setPhase('complete');
      }
      if (data.status === 'complete' && data.series_results && myNum === 2 && phase !== 'complete' && phase !== 'simulating') {
        setSeries(data.series_results);
        setIsWinner(data.winner_id === userId);
        setRevealIdx(0);
        setIntroShown(false);
        setPhase('simulating');
      }
    }, 8000);
    return () => clearInterval(t);
  }, [match?.id, phase, myNum, userId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-escape: if stuck in 'waiting' after DRAFT_SECONDS+30s, opponent disconnected
  useEffect(() => {
    if (phase !== 'waiting') return;
    const t = setTimeout(async () => {
      const opponentReady = myNum === 1 ? match?.player2_ready : match?.player1_ready;
      if (!opponentReady && match?.id) {
        const opponentId = myNum === 1 ? match.player2_id : match.player1_id;
        await forfeitMatch(match.id, opponentId, match);
      }
    }, (DRAFT_SECONDS + 30) * 1000);
    return () => clearTimeout(t);
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Game reveal sequence ─────────────────────────────────────────────────────
  useEffect(() => {
    if (phase !== 'simulating' || !series?.games || !introShown) return;
    if (revealIdx >= series.games.length) {
      const t = setTimeout(() => setPhase('complete'), 1400);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setRevealIdx(i => i + 1), 5000);
    return () => clearTimeout(t);
  }, [phase, revealIdx, series, introShown]);

  // ── Helpers ──────────────────────────────────────────────────────────────────
  function doSubmitRoster(r) {
    if (!match?.id || !myNum) return;
    submitRoster(match.id, myNum, r);
  }

  const handleReady = useCallback(() => {
    clearInterval(timerRef.current);
    doSubmitRoster(roster);
    setPhase('waiting');
  }, [match, myNum, roster]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleQuit() {
    if (match?.id) {
      const opponentReady = myNum === 1 ? match?.player2_ready : match?.player1_ready;
      if (phase === 'waiting' && !opponentReady) {
        // We readied, opponent never did — attribute the forfeit to them
        const opponentId = myNum === 1 ? match.player2_id : match.player1_id;
        await forfeitMatch(match.id, opponentId, match);
      } else {
        await forfeitMatch(match.id, userId, match);
      }
    }
    onBack();
  }

  const rules     = match?.requirements ?? [];
  const validated = rules.length ? validateRules(roster, rules) : [];

  // ── Phases ───────────────────────────────────────────────────────────────────

  if (phase === 'searching') {
    return (
      <div className={styles.screen}>
        <div className={styles.card}>
          <button className={styles.backBtn} onClick={() => { leaveQueue(userId); onBack(); }}>← Back</button>
          <div className={styles.searchingWrap}>
            <div className={styles.spinner} />
            <div className={styles.searchingTitle}>Finding Opponent…</div>
            <div className={styles.searchingNote}>Looking for a real opponent. Hang tight.</div>
            <div className={styles.onlinePills}>
              {liveCount != null && (
                <span className={styles.onlinePill}>
                  <span className={styles.onlineDot} /> {liveCount} online
                </span>
              )}
              {queueCount != null && (
                <span className={styles.searchingPill}>🔍 {queueCount} searching</span>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'drafting' || phase === 'waiting') {
    return (
      <MatchDraft
        roster={roster}
        setRoster={setRoster}
        rules={rules}
        validated={validated}
        timeLeft={timeLeft}
        timerUrgent={timeLeft <= 30 && timeLeft > 0}
        username={username}
        opponentName={opponentName}
        isWaiting={phase === 'waiting'}
        onReady={handleReady}
        onQuit={handleQuit}
      />
    );
  }

  if (phase === 'simulating' && !series) {
    return (
      <div className={styles.screen}>
        <div className={styles.card}>
          <div className={styles.searchingWrap}>
            <div className={styles.spinner} />
            <div className={styles.searchingTitle}>Simulating series…</div>
            <div className={styles.searchingNote}>Hang tight while the results come in.</div>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'simulating') {
    // Show team intro until user has seen it
    if (!introShown) {
      const myR  = myNum === 1 ? (match?.player1_roster ?? roster) : (match?.player2_roster ?? roster);
      const oppR = myNum === 1 ? (match?.player2_roster ?? {})     : (match?.player1_roster ?? {});
      return (
        <SimIntro
          myRoster={myR}
          oppRoster={oppR}
          username={username}
          opponentName={opponentName}
          onDone={() => setIntroShown(true)}
        />
      );
    }

    const myWins  = myNum === 1 ? series.wins1 : series.wins2;
    const oppWins = myNum === 1 ? series.wins2 : series.wins1;
    return (
      <div className={styles.screen}>
        <button className={styles.backBtn} style={{ alignSelf:'flex-start', margin:'18px 0 0 20px' }} onClick={onBack}>← Home</button>
        <div className={styles.seriesCard}>
          <div className={styles.seriesTitle}>SERIES — BEST OF 7</div>
          <div className={styles.seriesRecord}>
            <span className={styles.seriesMe}>{username} <strong>{myWins}</strong></span>
            <span className={styles.seriesDash}>—</span>
            <span className={styles.seriesOpp}><strong>{oppWins}</strong> {opponentName}</span>
          </div>
          <div className={styles.gamesList}>
            {series.games.slice(0, revealIdx).map((g, i) => {
              const myScore  = myNum === 1 ? g.score1 : g.score2;
              const oppScore = myNum === 1 ? g.score2 : g.score1;
              const iWon = myScore > oppScore;
              return (
                <div key={i} className={`${styles.gameRow} ${styles.gameReveal}`}>
                  <span className={styles.gameNum}>Game {g.gameNum}</span>
                  <span className={`${styles.gameResult} ${iWon ? styles.win : styles.loss}`}>{iWon ? 'W' : 'L'}</span>
                  <span className={styles.gameScore}>{myScore} – {oppScore}</span>
                  <span className={styles.homeAway}>{(g.homeIsP1 === (myNum === 1)) ? '🏠' : '✈️'}</span>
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
    const isForfeit = !series;
    const myWins  = myNum === 1 ? series?.wins1 : series?.wins2;
    const oppWins = myNum === 1 ? series?.wins2 : series?.wins1;
    const r1 = match?.player1_roster ?? {};
    const r2 = match?.player2_roster ?? {};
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
          {isForfeit ? (
            <>
              <div className={styles.coinsEarned}>+300 🪙 coins earned</div>
              <div className={styles.vsResult}>Opponent quit — you win by forfeit!</div>
            </>
          ) : (
            <>
              <div className={styles.finalRecord}>{myWins} – {oppWins}</div>
              <div className={styles.coinsEarned}>+{isWinner ? 300 : 100} 🪙 coins earned</div>
              <div className={styles.vsResult}>vs {opponentName}</div>
            </>
          )}
          {!isForfeit && <div className={styles.gameBreakdown}>
            <div className={styles.breakdownTitle}>TAP A GAME FOR STATS</div>
            {series?.games?.map((g, i) => {
              const myScore  = myNum === 1 ? g.score1 : g.score2;
              const oppScore = myNum === 1 ? g.score2 : g.score1;
              const iWon = myScore > oppScore;
              return (
                <button key={i} className={styles.breakdownRow} onClick={() => setSelectedGame(g)}>
                  <span className={styles.gameNum}>Game {g.gameNum}</span>
                  <span className={`${styles.gameResult} ${iWon ? styles.win : styles.loss}`}>{iWon ? 'W' : 'L'}</span>
                  <span className={styles.gameScore}>{myScore} – {oppScore}</span>
                  <span className={styles.breakdownChevron}>›</span>
                </button>
              );
            })}
          </div>}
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
                  { label: username,     roster: myNum === 1 ? r1 : r2, py: myNum === 1 ? 'passYds1' : 'passYds2', ry: myNum === 1 ? 'rushYds1' : 'rushYds2', td: myNum === 1 ? 'tds1' : 'tds2' },
                  { label: opponentName, roster: myNum === 1 ? r2 : r1, py: myNum === 1 ? 'passYds2' : 'passYds1', ry: myNum === 1 ? 'rushYds2' : 'rushYds1', td: myNum === 1 ? 'tds2' : 'tds1' },
                ].map(({ label, roster: r, py, ry, td }) => {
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
