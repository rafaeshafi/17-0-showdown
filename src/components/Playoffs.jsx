import { useState, useEffect, useRef } from 'react';
import { toPng } from 'html-to-image';
import { getPlayoffOpponent, simulatePlayoffGame, calculateTeamOverall } from '../utils/simulate.js';
import LbEntry from './LbEntry.jsx';
import { teamLogoUrl } from '../utils/logos.js';
import { ShareCard } from './ShareCard.jsx';
import { saveTeam } from '../utils/savedTeams.js';
import { useAuth } from '../hooks/useAuth.jsx';
import { saveTeamCloud } from '../utils/savedTeamsCloud.js';
import styles from './Playoffs.module.css';

// Maps config.eras → simulate.js eraMode string for leaderboard storage
function eraSimMode(eras) {
  if (eras && eras.includes('all')) return 'all-eras';
  if (!eras || eras.length === 0) return 'modern';
  const e = eras[0];
  return ['1970s','1980s','1990s','2000s','2010s-era','2020s-era'].includes(e) ? e : 'modern';
}

// ── Layout constants ───────────────────────────────────────────────────────────
const SH = 52;   // slot height (px) — one team row
const CW = 188;  // column width
const GW = 44;   // gap between columns (room for SVG lines)
const BH = 8 * SH;
const BW = 4 * CW + 3 * GW;

const colX   = (n) => n * (CW + GW);
const rightX = (n) => colX(n) + CW;
const midX   = (n) => colX(n) + CW + GW / 2;
const leftX  = (n) => colX(n + 1);

// Center-Y for each slot
const Y = {
  wc1:  SH * 1,
  bye:  SH * 3,
  wc2:  SH * 5,
  wc3:  SH * 7,
  div1: SH * 2,
  div2: SH * 6,
  cc:   SH * 4,
  sb:   SH * 4,
};

// ── Static AFC filler teams for non-user seeds ────────────────────────────────
const SEED_TEAMS = {
  1: { name: 'Kansas City Chiefs',    record: '14-3' },
  2: { name: 'Buffalo Bills',         record: '13-4' },
  3: { name: 'Baltimore Ravens',      record: '12-5' },
  4: { name: 'Cincinnati Bengals',    record: '11-6' },
  5: { name: 'Pittsburgh Steelers',   record: '10-7' },
  6: { name: 'Los Angeles Chargers',  record: '9-8'  },
  7: { name: 'Houston Texans',        record: '8-9'  },
};

function getUserSeed(wins) {
  if (wins >= 14) return 1;
  if (wins >= 12) return 2;
  if (wins >= 11) return 3;
  if (wins >= 10) return 4;
  if (wins >= 9)  return 5;
  if (wins >= 8)  return 6;
  return 7;
}

function buildSeeds(wins, losses, ties, userSeed) {
  const rec = `${wins}-${losses}${ties > 0 ? `-${ties}` : ''}`;
  const out = {};
  for (let s = 1; s <= 7; s++) {
    out[s] = s === userSeed
      ? { name: 'YOUR TEAM', record: rec, isUser: true }
      : { ...SEED_TEAMS[s], isUser: false };
  }
  return out;
}

// Which WC slot does the user land in?
function userWCSlot(seed) {
  if (seed === 2 || seed === 7) return 'wc1'; // rows 0-1
  if (seed === 3 || seed === 6) return 'wc2'; // rows 4-5
  if (seed === 4 || seed === 5) return 'wc3'; // rows 6-7
  return null; // seed 1 = bye
}

const ROUND_DEFS = [
  { key: 'wildcard',   label: 'Wild Card',         emoji: '🏈' },
  { key: 'divisional', label: 'Divisional Round',   emoji: '⚔️' },
  { key: 'confChamp',  label: 'Conf. Championship', emoji: '🔥' },
  { key: 'superBowl',  label: 'Super Bowl',         emoji: '🏆' },
];

// Deterministic pseudo-random from an integer seed
function dRand(n) {
  const x = Math.sin(n) * 10000;
  return x - Math.floor(x);
}

// Simulate a CPU-vs-CPU playoff matchup given the two seeds and a base seed
function simulateCpuMatchup(topSeed, botSeed, baseSeed) {
  const topAdv = (botSeed - topSeed) * 0.06; // lower seed number = slight edge
  const topWins  = dRand(baseSeed + 1) < 0.50 + topAdv;
  const winScore  = 17 + Math.round(dRand(baseSeed + 2) * 21);
  const lossScore = Math.max(0, Math.round(dRand(baseSeed + 3) * (winScore - 3)));
  return { topWins, topScore: topWins ? winScore : lossScore, botScore: topWins ? lossScore : winScore };
}

// ── SVG connector lines ────────────────────────────────────────────────────────
function BracketLines() {
  const s  = 'rgba(255,255,255,0.18)';
  const sw = 1.5;

  function elbow(y1, y2, targetY, c) {
    const x0 = rightX(c), mx = midX(c), x1 = leftX(c);
    return (
      <g key={`elbow-${c}-${y1}`}>
        <line x1={x0} y1={y1}      x2={mx} y2={y1}      stroke={s} strokeWidth={sw} />
        <line x1={x0} y1={y2}      x2={mx} y2={y2}      stroke={s} strokeWidth={sw} />
        <line x1={mx} y1={y1}      x2={mx} y2={y2}      stroke={s} strokeWidth={sw} />
        <line x1={mx} y1={targetY} x2={x1} y2={targetY} stroke={s} strokeWidth={sw} />
      </g>
    );
  }

  return (
    <svg
      width={BW} height={BH}
      style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none', overflow: 'visible' }}
    >
      {elbow(Y.wc1, Y.bye,  Y.div1, 0)}
      {elbow(Y.wc2, Y.wc3,  Y.div2, 0)}
      {elbow(Y.div1, Y.div2, Y.cc,  1)}
      <line x1={rightX(2)} y1={Y.cc} x2={leftX(2)} y2={Y.sb} stroke={s} strokeWidth={sw} />
    </svg>
  );
}

// ── Single team row ────────────────────────────────────────────────────────────
function TRow({ name, record, isUser, isTbd, result, score, nfcChamp }) {
  let cls = styles.trow;
  if (isUser)         cls += ' ' + styles.trowUser;
  if (isTbd)          cls += ' ' + styles.trowTbd;
  if (result === 'W') cls += ' ' + styles.trowWin;
  if (result === 'L') cls += ' ' + styles.trowLoss;

  const logoUrl = !isUser && !isTbd ? teamLogoUrl(name) : null;

  return (
    <div className={cls} style={{ height: SH }}>
      {logoUrl ? (
        <img
          src={logoUrl} alt="" className={styles.trowLogo}
          onError={e => { e.target.style.display = 'none'; }}
        />
      ) : isUser ? (
        <span className={styles.trowStar}>★</span>
      ) : null}
      <span className={styles.trowName}>
        {name}
        {nfcChamp && !isTbd && <span className={styles.nfcTag}>NFC</span>}
      </span>
      <span className={styles.trowRight}>
        {score != null   && <span className={styles.trowScore}>{score}</span>}
        {result === 'W' && score == null && <span className={styles.trowBadgeW}>W</span>}
        {result === 'L' && score == null && <span className={styles.trowBadgeL}>L</span>}
        {score == null && !result && record && <span className={styles.trowRecord}>{record}</span>}
      </span>
    </div>
  );
}

// ── Bye display (spans 2 slots) ────────────────────────────────────────────────
function ByeRow({ name, record, isUser }) {
  let cls = styles.byeRow;
  if (isUser) cls += ' ' + styles.trowUser;
  const logoUrl = !isUser ? teamLogoUrl(name) : null;
  return (
    <div className={cls} style={{ height: SH * 2 }}>
      {logoUrl ? (
        <img src={logoUrl} alt="" className={styles.trowLogo} onError={e => { e.target.style.display = 'none'; }} />
      ) : isUser ? (
        <span className={styles.trowStar}>★</span>
      ) : null}
      <span className={styles.trowName}>{name}</span>
      <span className={styles.byeRight}>
        <span className={styles.byeTag}>BYE</span>
        <span className={styles.trowRecord}>{record}</span>
      </span>
    </div>
  );
}

// ── Two-team matchup block ─────────────────────────────────────────────────────
function MatchupBlock({ top, bottom, height, played, userResult, oppResult }) {
  const topRes    = top.result    != null ? top.result    : (played ? (top.isUser ? userResult : oppResult) : null);
  const bottomRes = bottom.result != null ? bottom.result : (played ? (bottom.isUser ? userResult : oppResult) : null);
  const topScore    = played ? top.score    : null;
  const bottomScore = played ? bottom.score : null;

  return (
    <div className={styles.matchupBlock} style={{ height }}>
      <TRow {...top}    result={topRes}    score={topScore}    />
      <div className={styles.matchupDivider} />
      <TRow {...bottom} result={bottomRes} score={bottomScore} nfcChamp={bottom.nfcChamp} />
    </div>
  );
}

// ── Box score ──────────────────────────────────────────────────────────────────
function StatRow({ label, val }) {
  return (
    <div className={styles.statRow}>
      <span className={styles.statLabel}>{label}</span>
      <strong className={styles.statVal}>{val}</strong>
    </div>
  );
}

function BoxScore({ game }) {
  if (!game) return null;
  const won = game.result === 'W';
  return (
    <div className={`${styles.boxScore} ${won ? styles.boxScoreW : styles.boxScoreL}`}>
      <p className={styles.boxRound}>{game.roundEmoji} {game.roundLabel} — Final</p>

      <div className={styles.boxScoreboard}>
        <div className={styles.boxSide}>
          <span className={styles.boxTeamLabel}>YOUR TEAM</span>
          <span className={`${styles.boxNum} ${won ? styles.boxWin : styles.boxLoss}`}>
            {game.teamScore}
          </span>
        </div>
        <span className={styles.boxDash}>–</span>
        <div className={styles.boxSide}>
          {teamLogoUrl(game.opponent) && (
            <img
              src={teamLogoUrl(game.opponent)} alt=""
              className={styles.boxOppLogo}
              onError={e => { e.target.style.display = 'none'; }}
            />
          )}
          <span className={styles.boxTeamLabel}>{game.opponent}</span>
          <span className={`${styles.boxNum} ${!won ? styles.boxWin : styles.boxLoss}`}>
            {game.oppScore}
          </span>
        </div>
      </div>

      <div className={styles.boxStats}>
        <div className={styles.boxStatCol}>
          <p className={styles.boxStatHead}>YOUR STATS</p>
          <StatRow label="Pass Yards"  val={game.passYds}  />
          <StatRow label="Pass TDs"    val={game.passTDs}  />
          <StatRow label="INTs"        val={game.ints}     />
          <StatRow label="Rush Yards"  val={game.rushYds}  />
          <StatRow label="Rush TDs"    val={game.rushTDs}  />
          <StatRow label="Sacks"       val={Math.round(game.sacks)}    />
        </div>
        <div className={styles.boxStatDivider} />
        <div className={styles.boxStatCol}>
          <p className={styles.boxStatHead}>{game.opponent}</p>
          <StatRow label="Pass Yards"  val={game.oppPassYds}  />
          <StatRow label="Pass TDs"    val={game.oppPassTDs}  />
          <StatRow label="INTs"        val={game.oppInts}     />
          <StatRow label="Rush Yards"  val={game.oppRushYds}  />
          <StatRow label="Rush TDs"    val={game.oppRushTDs}  />
          <StatRow label="Sacks"       val={Math.round(game.oppSacks)}    />
        </div>
      </div>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────
export default function Playoffs({ results, roster, slots, config, onRestart, onChampion, isChallenge = false, challengeDate }) {
  const { wins, losses, ties, units, chemistry: chem } = results;
  const overall  = calculateTeamOverall(roster);
  const mode     = config?.mode ?? 'casual';
  const userSeed = getUserSeed(wins);
  const hasBye   = userSeed === 1;
  const seeds    = buildSeeds(wins, losses, ties, userSeed);
  const wcSlot   = userWCSlot(userSeed);

  const [gameSeeds, setGameSeeds]       = useState({});
  const [roundResults, setRoundResults] = useState({});
  const [cpuResults, setCpuResults]     = useState({});
  const [lastGame, setLastGame]         = useState(null);
  const [endPhase, setEndPhase]         = useState(null); // 'eliminated' | 'champion'
  const [saving, setSaving]             = useState(false);
  const [teamSaved, setTeamSaved]       = useState(false);
  const [naming, setNaming]             = useState(false);
  const [teamName, setTeamName]         = useState('');
  const boxRef  = useRef(null);
  const cardRef = useRef(null);

  const { user } = useAuth();

  async function handleSaveTeam() {
    if (user) {
      const saved = await saveTeamCloud(user.id, { roster, slots, results, playoffRun: roundResults, name: teamName });
      if (saved) setTeamSaved(true);
    } else {
      saveTeam({ roster, slots, results, playoffRun: roundResults, name: teamName });
      setTeamSaved(true);
    }
  }

  async function handleScreenshot() {
    if (!cardRef.current || saving) return;
    setSaving(true);
    try {
      const dataUrl = await toPng(cardRef.current, { pixelRatio: 2, cacheBust: true });
      const a = document.createElement('a');
      a.download = isChallenge && challengeDate
        ? `17-0_challenge_${challengeDate}.png`
        : `17-0_squad_${wins}-${losses}.png`;
      a.href = dataUrl;
      a.click();
    } catch (e) {
      console.error('Screenshot failed:', e);
    } finally {
      setSaving(false);
    }
  }

  const userRounds   = ROUND_DEFS.filter(r => !(hasBye && r.key === 'wildcard'));
  const nextUnplayed = userRounds.find(r => !roundResults[r.key]);
  const currentRound = endPhase ? null : nextUnplayed;

  // Draw game seed as soon as a round becomes active
  useEffect(() => {
    if (!currentRound) return;
    if (gameSeeds[currentRound.key]) return;
    const s = Date.now() + userRounds.indexOf(currentRound) * 9999;
    setGameSeeds(prev => ({ ...prev, [currentRound.key]: s }));
  }, [currentRound?.key]); // eslint-disable-line

  // Seed-1 bye team: simulate all three WC games once the divisional seed is set
  useEffect(() => {
    if (!hasBye || !gameSeeds.divisional || cpuResults.wc1) return;
    const base = gameSeeds.divisional;
    setCpuResults(prev => ({
      ...prev,
      wc1: simulateCpuMatchup(2, 7, base + 7001),
      wc2: simulateCpuMatchup(3, 6, base + 7002),
      wc3: simulateCpuMatchup(4, 5, base + 7003),
    }));
  }, [gameSeeds.divisional]); // eslint-disable-line

  const currentOpponent = currentRound && gameSeeds[currentRound.key]
    ? getPlayoffOpponent(currentRound.key, gameSeeds[currentRound.key])
    : null;

  function handleSimulate() {
    if (!currentRound || !gameSeeds[currentRound.key]) return;
    const g = simulatePlayoffGame(units, chem, currentRound.key, gameSeeds[currentRound.key]);
    if (!g) return;
    const full = { ...g, roundLabel: currentRound.label, roundEmoji: currentRound.emoji };
    setRoundResults(prev => ({ ...prev, [currentRound.key]: full }));
    setLastGame(full);

    // Simulate the non-user games for this round
    const base = gameSeeds[currentRound.key];
    if (currentRound.key === 'wildcard') {
      const WC_PAIRS = { wc1: [2, 7], wc2: [3, 6], wc3: [4, 5] };
      const newCpu = {};
      for (const [slot, [s1, s2]] of Object.entries(WC_PAIRS)) {
        if (slot !== wcSlot) newCpu[slot] = simulateCpuMatchup(s1, s2, base + s1 * 1001 + s2 * 101);
      }
      setCpuResults(prev => ({ ...prev, ...newCpu }));
    } else if (currentRound.key === 'divisional') {
      const isUserTopGame = userSeed === 1 || wcSlot === 'wc1';
      if (isUserTopGame) {
        const s1 = cpuResults.wc2?.topWins ? 3 : 6;
        const s2 = cpuResults.wc3?.topWins ? 4 : 5;
        setCpuResults(prev => ({ ...prev, divOther: { topSeed: s1, botSeed: s2, ...simulateCpuMatchup(s1, s2, base + 9001) } }));
      } else {
        const s2 = cpuResults.wc1?.topWins ? 2 : 7;
        setCpuResults(prev => ({ ...prev, divOther: { topSeed: 1, botSeed: s2, ...simulateCpuMatchup(1, s2, base + 9001) } }));
      }
    }

    if (g.result === 'L') {
      setEndPhase('eliminated');
    } else if (currentRound.key === 'superBowl') {
      setEndPhase('champion');
      onChampion?.(user); // pass user — Playoffs already has useAuth
    }
    setTimeout(() => boxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
  }

  // ── Bracket slot builders ───────────────────────────────────────────────────

  function tbd() {
    return { name: 'TBD', record: '', isUser: false, isTbd: true };
  }

  function wcData(slotKey, topSeed, botSeed) {
    const isUserSlot = slotKey === wcSlot;
    const res        = roundResults.wildcard;

    if (!isUserSlot) {
      const other = cpuResults[slotKey];
      if (other) {
        return {
          top:    { ...seeds[topSeed], score: other.topScore, result: other.topWins ? 'W' : 'L' },
          bottom: { ...seeds[botSeed], score: other.botScore, result: other.topWins ? 'L' : 'W' },
          played: true, userResult: null, oppResult: null,
        };
      }
      return {
        top: { ...seeds[topSeed] }, bottom: { ...seeds[botSeed] },
        played: false, userResult: null, oppResult: null,
      };
    }

    const oppName  = res?.opponent
      ?? (gameSeeds.wildcard ? getPlayoffOpponent('wildcard', gameSeeds.wildcard) : '???');
    const userIsTop = userSeed === 2 || userSeed === 3 || userSeed === 4;
    const userRow   = { name: 'YOUR TEAM', record: seeds[userSeed].record, isUser: true };
    const oppRow    = { name: oppName, record: '', isUser: false };
    return {
      top:    userIsTop ? { ...userRow, score: res?.teamScore ?? null }
                        : { ...oppRow,  score: res?.oppScore  ?? null },
      bottom: userIsTop ? { ...oppRow,  score: res?.oppScore  ?? null }
                        : { ...userRow, score: res?.teamScore ?? null },
      played: !!res,
      userResult: res?.result ?? null,
      oppResult:  res ? (res.result === 'W' ? 'L' : 'W') : null,
    };
  }

  function divData(gameNum) {
    const isUserTopGame = userSeed === 1 || wcSlot === 'wc1';
    const isUserBotGame = wcSlot === 'wc2' || wcSlot === 'wc3';
    const isUserGame    = (gameNum === 1 && isUserTopGame) || (gameNum === 2 && isUserBotGame);
    const res           = roundResults.divisional;
    const eliminated    = endPhase === 'eliminated' && !roundResults.divisional;

    // User was eliminated before this round
    if (isUserGame && eliminated) {
      return { top: tbd(), bottom: tbd(), played: false, userResult: null, oppResult: null };
    }

    // CPU game slot
    if (!isUserGame) {
      const other = cpuResults.divOther;
      if (gameNum === 1) {
        // Div1: Seed 1 vs WC1 winner
        const wc1r = cpuResults.wc1;
        const botSd = wc1r ? (wc1r.topWins ? 2 : 7) : null;
        if (other) {
          return {
            top:    { ...seeds[1],              score: other.topScore, result: other.topWins ? 'W' : 'L' },
            bottom: botSd ? { ...seeds[botSd], score: other.botScore, result: other.topWins ? 'L' : 'W' } : tbd(),
            played: true, userResult: null, oppResult: null,
          };
        }
        return {
          top: { ...seeds[1] },
          bottom: botSd ? { ...seeds[botSd] } : tbd(),
          played: false, userResult: null, oppResult: null,
        };
      } else {
        // Div2: WC2 winner vs WC3 winner
        const wc2r = cpuResults.wc2;
        const wc3r = cpuResults.wc3;
        const topSd = wc2r ? (wc2r.topWins ? 3 : 6) : null;
        const botSd = wc3r ? (wc3r.topWins ? 4 : 5) : null;
        if (other) {
          return {
            top:    topSd ? { ...seeds[topSd], score: other.topScore, result: other.topWins ? 'W' : 'L' } : tbd(),
            bottom: botSd ? { ...seeds[botSd], score: other.botScore, result: other.topWins ? 'L' : 'W' } : tbd(),
            played: true, userResult: null, oppResult: null,
          };
        }
        return {
          top: topSd ? { ...seeds[topSd] } : tbd(),
          bottom: botSd ? { ...seeds[botSd] } : tbd(),
          played: false, userResult: null, oppResult: null,
        };
      }
    }

    // User's divisional game
    const oppName   = res?.opponent
      ?? (gameSeeds.divisional ? getPlayoffOpponent('divisional', gameSeeds.divisional) : '...');
    const userOnTop = gameNum === 1 ? userSeed === 1 : wcSlot === 'wc2';
    const userRow   = { name: 'YOUR TEAM', record: seeds[userSeed].record, isUser: true };
    const oppRow    = { name: oppName, record: '', isUser: false };
    return {
      top:    userOnTop ? { ...userRow, score: res?.teamScore ?? null }
                        : { ...oppRow,  score: res?.oppScore  ?? null },
      bottom: userOnTop ? { ...oppRow,  score: res?.oppScore  ?? null }
                        : { ...userRow, score: res?.teamScore ?? null },
      played: !!res,
      userResult: res?.result ?? null,
      oppResult:  res ? (res.result === 'W' ? 'L' : 'W') : null,
    };
  }

  function ccData() {
    const res        = roundResults.confChamp;
    const eliminated = endPhase === 'eliminated' && !roundResults.confChamp;
    if (eliminated) return { top: tbd(), bottom: tbd(), played: false, userResult: null, oppResult: null };
    const oppName = res?.opponent
      ?? (gameSeeds.confChamp ? getPlayoffOpponent('confChamp', gameSeeds.confChamp) : '...');
    return {
      top:    { name: 'YOUR TEAM', record: seeds[userSeed].record, isUser: true,  score: res?.teamScore ?? null },
      bottom: { name: oppName, record: '', isUser: false, score: res?.oppScore ?? null },
      played: !!res, userResult: res?.result ?? null,
      oppResult: res ? (res.result === 'W' ? 'L' : 'W') : null,
    };
  }

  function sbData() {
    const res        = roundResults.superBowl;
    const eliminated = endPhase === 'eliminated' && !roundResults.superBowl;
    if (eliminated) return { top: tbd(), bottom: tbd(), played: false, userResult: null, oppResult: null };
    const oppName = res?.opponent
      ?? (gameSeeds.superBowl ? getPlayoffOpponent('superBowl', gameSeeds.superBowl) : '...');
    return {
      top:    { name: 'YOUR TEAM', record: seeds[userSeed].record, isUser: true,  score: res?.teamScore ?? null },
      bottom: { name: oppName, record: 'NFC Champion', isUser: false, nfcChamp: true, score: res?.oppScore ?? null },
      played: !!res, userResult: res?.result ?? null,
      oppResult: res ? (res.result === 'W' ? 'L' : 'W') : null,
    };
  }

  const wc1  = wcData('wc1', 2, 7);
  const wc2  = wcData('wc2', 3, 6);
  const wc3  = wcData('wc3', 4, 5);
  const div1 = divData(1);
  const div2 = divData(2);
  const cc   = ccData();
  const sb   = sbData();

  const COL_LABELS = ['Wild Card', 'Divisional', 'AFC Champ.', 'Super Bowl'];

  return (
    <div className={`${styles.page} ${isChallenge ? styles.pageChallenge : ''}`}>
      <div className={styles.inner}>

        {/* Header */}
        <header className={styles.header}>
          <div>
            <h1 className={styles.title}>🏆 Playoffs</h1>
            <p className={styles.subtitle}>
              {wins}–{losses}{ties > 0 ? `–${ties}` : ''} · Seed #{userSeed}
              {hasBye ? ' · First-Round Bye 🎟️' : ''}
            </p>
          </div>
          <div className={styles.headerActions}>
            <button className={styles.homeBtn} onClick={onRestart}>← Home</button>
            {endPhase === 'champion' && <div className={styles.champBadge}>SUPER BOWL CHAMPS 🏆</div>}
          </div>
        </header>

        {/* Bracket */}
        <div className={styles.bracketConferenceBar}>
          <div className={styles.confLabel}>🏈 AFC PLAYOFFS</div>
          <div className={styles.confDivider} />
          <div className={styles.confLabelNfc}>🏆 SUPER BOWL</div>
        </div>
        <div className={styles.bracketScrollWrap}>
        <div className={styles.bracketScroll}>
          <div style={{ position: 'relative', width: BW, height: BH + 40 }}>

            <BracketLines />

            <div style={{ position: 'absolute', top: 0, left: colX(0), width: CW }}>
              <MatchupBlock {...wc1} height={SH * 2} />
            </div>
            <div style={{ position: 'absolute', top: SH * 2, left: colX(0), width: CW }}>
              <ByeRow name={seeds[1].name} record={seeds[1].record} isUser={userSeed === 1} />
            </div>
            <div style={{ position: 'absolute', top: SH * 4, left: colX(0), width: CW }}>
              <MatchupBlock {...wc2} height={SH * 2} />
            </div>
            <div style={{ position: 'absolute', top: SH * 6, left: colX(0), width: CW }}>
              <MatchupBlock {...wc3} height={SH * 2} />
            </div>

            <div style={{ position: 'absolute', top: 0, left: colX(1), width: CW }}>
              <MatchupBlock {...div1} height={SH * 4} />
            </div>
            <div style={{ position: 'absolute', top: SH * 4, left: colX(1), width: CW }}>
              <MatchupBlock {...div2} height={SH * 4} />
            </div>

            <div style={{ position: 'absolute', top: 0, left: colX(2), width: CW }}>
              <MatchupBlock {...cc} height={SH * 8} />
            </div>

            <div style={{ position: 'absolute', top: 0, left: colX(3), width: CW }}>
              <MatchupBlock {...sb} height={SH * 8} />
            </div>

            {COL_LABELS.map((lbl, i) => (
              <div
                key={lbl}
                style={{ position: 'absolute', top: BH + 10, left: colX(i), width: CW, textAlign: 'center' }}
              >
                <span className={styles.colLabel}>{lbl}</span>
              </div>
            ))}
          </div>
        </div>
        </div>

        {/* Simulate */}
        {currentRound && currentOpponent && (
          <div className={styles.simSection}>
            <p className={styles.simRoundLabel}>{currentRound.emoji} {currentRound.label}</p>
            <div className={styles.simMatchup}>
              <div className={`${styles.simTeam} ${styles.simTeamUser}`}>
                <span className={styles.simStar}>★</span>
                <div>
                  <p className={styles.simTeamName}>YOUR TEAM</p>
                  <p className={styles.simTeamRecord}>{wins}–{losses}{ties > 0 ? `–${ties}` : ''}</p>
                </div>
              </div>
              <div className={styles.simVs}>VS</div>
              <div className={styles.simTeam}>
                {teamLogoUrl(currentOpponent) ? (
                  <img
                    src={teamLogoUrl(currentOpponent)}
                    alt="" className={styles.simLogo}
                    onError={e => { e.target.style.display = 'none'; }}
                  />
                ) : (
                  <span className={styles.simIcon}>🏈</span>
                )}
                <div>
                  <p className={styles.simTeamName}>{currentOpponent}</p>
                  <p className={styles.simTeamRecord}>
                    {currentRound?.key === 'superBowl' ? 'NFC Champion' : 'Playoff Team'}
                  </p>
                </div>
              </div>
            </div>
            <button className={styles.simBtn} onClick={handleSimulate}>
              Simulate {currentRound.label}
            </button>
          </div>
        )}

        {/* Box score */}
        <div ref={boxRef}>
          {lastGame && <BoxScore game={lastGame} />}
        </div>

        {/* Full playoff run summary — shown once the run ends */}
        {endPhase && Object.keys(roundResults).length > 0 && (
          <div className={styles.runSummary}>
            <h3 className={styles.runSummaryTitle}>📋 Full Playoff Run</h3>
            {hasBye && (
              <div className={styles.runRow}>
                <span className={styles.runRound}>🏆 Wild Card</span>
                <span className={styles.runBye}>First-Round Bye</span>
              </div>
            )}
            {ROUND_DEFS
              .filter(r => !(hasBye && r.key === 'wildcard'))
              .map(r => {
                const g = roundResults[r.key];
                if (!g) return null;
                return (
                  <div key={r.key} className={`${styles.runRow} ${g.result === 'W' ? styles.runW : styles.runL}`}>
                    <span className={styles.runRound}>{r.emoji} {r.label}</span>
                    <span className={styles.runOpp}>vs {g.opponent}</span>
                    <span className={styles.runScore}>{g.teamScore}–{g.oppScore}</span>
                    <span className={styles.runResult}>{g.result === 'W' ? '✅' : '❌'}</span>
                  </div>
                );
              })}
          </div>
        )}

        {/* Eliminated */}
        {endPhase === 'eliminated' && (
          <div className={styles.endCard}>
            <span className={styles.endEmoji}>😤</span>
            <h2 className={styles.endTitle}>Playoff Run Over</h2>
            <p className={styles.endSub}>
              Eliminated in the <strong>{lastGame?.roundLabel}</strong>.
              Better luck next season.
            </p>
            {!isChallenge && (
              <LbEntry wins={wins} losses={losses} ties={ties} ovr={overall}
                mode={mode} eraMode={eraSimMode(config?.eras)}
                madePlayoffs={true} wonSuperBowl={false} />
            )}
            <div className={styles.endActions}>
              {!isChallenge && (
                teamSaved ? (
                  <button className={`${styles.saveTeamBtn} ${styles.saveTeamBtnSaved}`} disabled>
                    ✅ {teamName.trim() ? `Saved as “${teamName.trim()}”` : 'Team Saved'}
                  </button>
                ) : naming ? (
                  <div className={styles.saveRow}>
                    <input
                      className={styles.teamNameInput}
                      placeholder="Name your squad (optional)"
                      value={teamName}
                      maxLength={40}
                      autoFocus
                      onChange={e => setTeamName(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter')  handleSaveTeam();
                        if (e.key === 'Escape') setNaming(false);
                      }}
                    />
                    <button className={styles.saveConfirmBtn} onClick={handleSaveTeam}>Save</button>
                  </div>
                ) : (
                  <button className={styles.saveTeamBtn} onClick={() => setNaming(true)}>
                    💾 Save Team
                  </button>
                )
              )}
              <button className={styles.restartBtn} onClick={onRestart}>🔄 Try Again</button>
            </div>
          </div>
        )}

        {/* Champion */}
        {endPhase === 'champion' && (
          <div className={styles.champCard}>
            <span className={styles.champEmoji}>🏆</span>
            <h2 className={styles.champTitle}>SUPER BOWL CHAMPIONS</h2>
            <p className={styles.champSub}>A dynasty for the ages.</p>
            {!isChallenge && (
              <LbEntry wins={wins} losses={losses} ties={ties} ovr={overall}
                mode={mode} eraMode={eraSimMode(config?.eras)}
                madePlayoffs={true} wonSuperBowl={true} />
            )}
            <div className={styles.endActions}>
              {!isChallenge && (
                teamSaved ? (
                  <button className={`${styles.saveTeamBtn} ${styles.saveTeamBtnSaved}`} disabled>
                    ✅ {teamName.trim() ? `Saved as “${teamName.trim()}”` : 'Team Saved'}
                  </button>
                ) : naming ? (
                  <div className={styles.saveRow}>
                    <input
                      className={styles.teamNameInput}
                      placeholder="Name your squad (optional)"
                      value={teamName}
                      maxLength={40}
                      autoFocus
                      onChange={e => setTeamName(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter')  handleSaveTeam();
                        if (e.key === 'Escape') setNaming(false);
                      }}
                    />
                    <button className={styles.saveConfirmBtn} onClick={handleSaveTeam}>Save</button>
                  </div>
                ) : (
                  <button className={styles.saveTeamBtn} onClick={() => setNaming(true)}>
                    💾 Save Team
                  </button>
                )
              )}
              <button className={styles.restartBtn} onClick={onRestart}>🔄 Play Again</button>
            </div>
          </div>
        )}

        {/* Squad card — shown after playoff run ends */}
        {endPhase && roster && slots && (
          <div className={styles.squadCardSection}>
            <h2 className={styles.squadCardTitle}>Squad Card</h2>
            <p className={styles.squadCardHint}>Download a card of your squad and result to share.</p>
            <div className={styles.squadCardWrap}>
              <ShareCard cardRef={cardRef} roster={roster} slots={slots} results={results} eraMode={eraSimMode(config?.eras)} challengeDate={challengeDate} />
            </div>
            <button
              className={`${styles.squadCardBtn} ${saving ? styles.squadCardBtnSaving : ''}`}
              onClick={handleScreenshot}
              disabled={saving}
            >
              {saving ? '⏳ Saving…' : '📷 Download Squad Card'}
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
