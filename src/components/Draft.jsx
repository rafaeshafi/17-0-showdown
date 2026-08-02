import { useState, useMemo } from 'react';
import { validateRules, allRulesMet } from '../utils/dailyChallenge.js';
import { NFL_SQUADS } from '../data/players.js';
import { NFL_SQUADS_1970s } from '../data/players-1970s.js';
import { NFL_SQUADS_1980s } from '../data/players-1980s.js';
import { NFL_SQUADS_1990s } from '../data/players-1990s.js';
import { NFL_SQUADS_2000s } from '../data/players-2000s.js';
import { NFL_SQUADS_2010s } from '../data/players-2010s.js';
import { NFL_SQUADS_2020s } from '../data/players-2020s.js';
import { PLAYER_STATS } from '../data/player-stats.js';
import { simulateSeason } from '../utils/simulate.js'; // kept as sync fallback
import { teamLogoUrl } from '../utils/logos.js';
import Field from './Field.jsx';
import styles from './Draft.module.css';

// Modern squads: year-specific entries (e.g. "2019 Chiefs") from the main players.js.
// Used by the "2010 – Present" (individual year) mode only.
const MODERN_SQUADS = NFL_SQUADS.filter(s => s.era === '2010s' || s.era === '2020s');

// Era-consolidated pools (one squad per team per decade)
const ERA_MAP = {
  '1970s':     NFL_SQUADS_1970s,
  '1980s':     NFL_SQUADS_1980s,
  '1990s':     NFL_SQUADS_1990s,
  '2000s':     NFL_SQUADS_2000s,
  '2010s-era': NFL_SQUADS_2010s,
  '2020s-era': NFL_SQUADS_2020s,
};

// Maps eras array → simulate.js eraMode key for opponent scheduling
function erasToSimEra(eras) {
  if (!eras || eras.length === 0 || eras.includes('all')) return 'modern';
  const e = eras[0];
  if (['1970s','1980s','1990s','2000s','2010s-era','2020s-era'].includes(e)) return e;
  return 'modern';
}

// ── Seeded deterministic shuffle ─────────────────────────────────────────────
// Uses a simple LCG so the same squad id always produces the same order,
// regardless of how many times React re-evaluates the memo.
function seededShuffle(arr, seed) {
  let s = seed >>> 0;
  const rng = () => { s = Math.imul(s, 1664525) + 1013904223 | 0; return (s >>> 0) / 4294967296; };
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
seededShuffle.hash = (str) => {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = Math.imul(h, 33) ^ str.charCodeAt(i);
  return h >>> 0;
};

// ── Position / stat helpers ───────────────────────────────────────────────────
const POS_COLOR_CLASS = {
  QB:'pos-qb', RB:'pos-rb', WR:'pos-wr', TE:'pos-te',
  OL:'pos-ol', DL:'pos-dl', LB:'pos-lb', CB:'pos-cb',
  S:'pos-s', K:'pos-k', EDGE:'pos-edge',
};

function getEligibleSlots(playerPos, slots, roster) {
  return slots
    .filter(slot => slot.accepts.includes(playerPos) && !roster[slot.id])
    .map(slot => slot.id);
}

function filledCount(roster) {
  return Object.values(roster).filter(Boolean).length;
}

function getEraPool(eras) {
  if (!eras || eras.length === 0 || eras.includes('all')) {
    // All Eras uses era-consolidated squads (not individual year squads)
    return [
      ...NFL_SQUADS_1970s, ...NFL_SQUADS_1980s,
      ...NFL_SQUADS_1990s, ...NFL_SQUADS_2000s,
      ...NFL_SQUADS_2010s, ...NFL_SQUADS_2020s,
    ];
  }
  // "2010 – Present" individual mode: eras = ['2010s','2020s'], route to MODERN_SQUADS
  if (eras.includes('2010s') || eras.includes('2020s')) {
    return MODERN_SQUADS.filter(s => eras.includes(s.era));
  }
  // Era-consolidated decade modes
  const pool = [];
  for (const era of eras) {
    const squads = ERA_MAP[era];
    if (squads) pool.push(...squads);
  }
  return pool.length > 0 ? pool : MODERN_SQUADS;
}

function pickRandomSquad(pool, exclude = []) {
  const available = pool.filter(s => !exclude.includes(s.id));
  if (available.length === 0) return pool[Math.floor(Math.random() * pool.length)];
  return available[Math.floor(Math.random() * available.length)];
}

function roundToHalf(n) { return Math.round(n * 2) / 2; }

// Derive a display OVR from real stats so the badge is consistent with the pills.
// Only called when real stats exist. Returns null for non-skill positions.
function statsToOvr(stats, pos) {
  const get = (l) => { const s = stats.find(x => x.l === l); return s ? +s.v : 0; };
  const clamp = (n) => Math.min(99, Math.max(72, Math.round(n)));
  switch (pos) {
    case 'QB': { const rtg = get('RTG'), yds = get('YDS'), td = get('TD');
      return clamp(rtg * 0.6 + yds / 400 + td * 0.2 + 10); }
    case 'RB': { const yds = get('YDS'), td = get('TD'), avg = get('AVG');
      return clamp(50 + (yds - 500) / 40 + td * 1.5 + (avg - 4.0) * 4); }
    case 'WR': { const yds = get('YDS'), td = get('TD'), rec = get('REC');
      return clamp(yds * 0.032 + td * 0.8 + rec * 0.05 + 40); }
    case 'TE': { const yds = get('YDS'), td = get('TD'), rec = get('REC');
      return clamp(yds * 0.038 + td * 1.5 + rec * 0.05 + 42); }
    default: return null;
  }
}

function getPlayerStats(player, teamName = '', era = '', city = '') {
  const key = `${player.name}|${teamName}|${era}`;
  let real = PLAYER_STATS[key];
  // Year-specific squads may use short team names ('Cowboys','2010s') while stats
  // keys use full-name consolidated form ('Dallas Cowboys','2010s-era'). Try that.
  if (!real && !era.endsWith('-era')) {
    const fullTeam = (city && !teamName.toLowerCase().includes(city.toLowerCase()))
      ? `${city} ${teamName}` : teamName;
    const altKey = `${player.name}|${fullTeam}|${era}-era`;
    real = PLAYER_STATS[altKey];
  }
  if (real) return { stats: real, real: true };
  const ovr = player.overall;
  const t  = Math.max(0, Math.min(1, (ovr - 75) / 24));
  const i  = (a, b) => Math.round(a + (b - a) * t);
  const f  = (a, b) => +(a + (b - a) * t).toFixed(1);
  const rh = (a, b) => roundToHalf(a + (b - a) * t);
  switch (player.positions[0]) {
    case 'QB': return { stats: [{l:'YDS',v:i(2600,4800)},{l:'TD',v:i(15,40)},{l:'INT',v:i(16,4)},{l:'RTG',v:f(76,117)}], real: false };
    case 'RB': return { stats: [{l:'CAR',v:i(120,310)},{l:'YDS',v:i(480,1580)},{l:'TD',v:i(3,15)},{l:'AVG',v:f(3.2,5.4)}], real: false };
    case 'WR': return { stats: [{l:'REC',v:i(30,108)},{l:'YDS',v:i(380,1540)},{l:'TD',v:i(2,14)}], real: false };
    case 'TE': return { stats: [{l:'REC',v:i(25,88)},{l:'YDS',v:i(250,1080)},{l:'TD',v:i(2,12)}], real: false };
    case 'OL': return { stats: [{l:'GMS',v:i(10,17)},{l:'SNPS',v:i(680,1080)}], real: false };
    case 'DL': return { stats: [{l:'SACKS',v:rh(2,15.5)},{l:'TKL',v:i(22,70)},{l:'TFL',v:i(4,22)}], real: false };
    case 'LB': return { stats: [{l:'TKL',v:i(55,142)},{l:'SACKS',v:rh(0.5,9)},{l:'INT',v:i(0,5)}], real: false };
    case 'CB': return { stats: [{l:'INT',v:i(0,8)},{l:'PBU',v:i(4,21)},{l:'TKL',v:i(30,78)}], real: false };
    case 'S':  return { stats: [{l:'TKL',v:i(50,128)},{l:'INT',v:i(0,7)},{l:'PBU',v:i(3,16)}], real: false };
    case 'K':  return { stats: [{l:'FG%',v:`${i(70,96)}%`},{l:'LNG',v:i(42,62)},{l:'PTS',v:i(60,142)}], real: false };
    default:   return { stats: [], real: false };
  }
}

// ── Run simulation off the main thread (Web Worker) ───────────────────────────
function startSimulation(roster, seed, eraMode, onDone) {
  // Guard so onDone is called exactly once even if both worker and fallback fire
  let settled = false;
  function settle(data) {
    if (settled) return;
    settled = true;
    onDone(data);
  }

  // Hard timeout: if the worker doesn't post back within 4 s, run synchronously.
  const fallback = setTimeout(() => {
    try { settle(simulateSeason(roster, null, seed, eraMode)); }
    catch (e) { console.error('Simulation fallback error:', e); }
  }, 4000);

  try {
    const worker = new Worker(
      new URL('../utils/simulate.worker.js', import.meta.url),
      { type: 'module' }
    );
    worker.onmessage = ({ data }) => {
      clearTimeout(fallback);
      worker.terminate();
      settle(data);
    };
    worker.onerror = () => {
      clearTimeout(fallback);
      worker.terminate();
      try { settle(simulateSeason(roster, null, seed, eraMode)); }
      catch (e) { console.error('Simulation sync error:', e); }
    };
    worker.postMessage({ roster, seed, eraMode });
  } catch {
    clearTimeout(fallback);
    // Worker not available — yield one frame so the UI paints, then run sync
    requestAnimationFrame(() => {
      try { settle(simulateSeason(roster, null, seed, eraMode)); }
      catch (e) { console.error('Simulation rAF error:', e); }
    });
  }
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function Draft({ config, slots, roster, setRoster, rerollsLeft, setRerollsLeft, onFinish, challengeRules, onReset }) {
  const isAllEras      = !config.eras || config.eras.includes('all') || config.eras.length === 0;
  // Multi-era: All Eras mode, or Modern mode which bundles both 2010s + 2020s individual squads.
  // Single-decade modes (e.g. ['1980s'] or ['2010s-era']) only have one era — no point swapping.
  const isMultiEraMode = isAllEras || (config.eras && config.eras.length > 1);

  const [phase, setPhase]               = useState('spin');
  const [spinning, setSpinning]         = useState(false);
  const [squad, setSquad]               = useState(null);
  const [spinLabel, setSpinLabel]       = useState('');
  const [usedSquads, setUsedSquads]     = useState([]);
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [eligibleSlots, setEligibleSlots]   = useState([]);
  const [simulating, setSimulating]     = useState(false);
  // Era respin: one per run in any multi-era mode (All Eras or Modern)
  const [eraReshufflesLeft, setEraReshufflesLeft] = useState(isMultiEraMode ? 1 : 0);
  const [lastSpunEra, setLastSpunEra]   = useState(null);

  const totalFilled = filledCount(roster);
  const totalSlots  = slots.length;
  const remaining   = totalSlots - totalFilled;
  const showRatings = config.showRatings;

  const pickedNames = new Set(
    Object.values(roster).filter(Boolean).map(p => p.name)
  );

  function usablePlayersFromSquad(sq) {
    return sq.players.filter(p => {
      if (pickedNames.has(p.name)) return false;
      return getEligibleSlots(p.positions[0], slots, roster).length > 0;
    });
  }

  function doSpin(isReroll = false, poolOverride = null) {
    if (spinning) return;
    if (isReroll && rerollsLeft <= 0) return;
    if (isReroll) setRerollsLeft(r => r - 1);
    setSpinning(true); setPhase('spin');
    setSelectedPlayer(null); setSquad(null);

    const pool = poolOverride || getEraPool(config.eras);
    let step = 0;
    const interval = setInterval(() => {
      const rand = pool[Math.floor(Math.random() * pool.length)];
      setSpinLabel(`${rand.city} ${rand.decade}`);
      step++;
      if (step >= 8) {
        clearInterval(interval);
        const chosen = pickRandomSquad(pool, usedSquads);
        setSquad(chosen);
        setLastSpunEra(chosen.era);
        setSpinLabel('');
        setUsedSquads(prev => [...prev, chosen.id]);
        setSpinning(false);
        setPhase('pick');
      }
    }, 100);
  }

  // New Team: same year/decade, different franchise. Uses a reroll credit.
  // Uses squad.decade (specific year in Modern mode, e.g. '2019'; decade string in era modes, e.g. '1980s')
  // so the year is locked and only the franchise changes.
  function doTeamReroll() {
    if (rerollsLeft <= 0 || spinning || !squad) return;
    const modePool  = getEraPool(config.eras);
    const sameDecade = modePool.filter(s => s.decade === squad.decade && s.id !== squad.id);
    const fallback   = modePool.filter(s => s.id !== squad.id);
    doSpin(true, sameDecade.length > 0 ? sameDecade : (fallback.length > 0 ? fallback : modePool));
  }

  // New Era / New Year: same franchise, different decade or year. Uses its own eraReshufflesLeft credit.
  // Franchise is the leading abbreviation in the squad id ('kc' from 'kc-2019' or 'kc-2010s-era').
  function doEraRespin() {
    if (eraReshufflesLeft <= 0 || spinning || !squad) return;
    setEraReshufflesLeft(e => e - 1);
    const abbr     = squad.id.split('-')[0];
    const basePool = isAllEras ? getEraPool(['all']) : MODERN_SQUADS;
    // Same franchise, different year/decade — always keep the team, only change the time period.
    const sameTeam = basePool.filter(s => s.id.split('-')[0] === abbr && s.decade !== squad.decade);
    // Fallback (e.g. expansion team with no other era entries): any squad from a different decade.
    const fallback = basePool.filter(s => s.decade !== squad.decade);
    doSpin(false, sameTeam.length > 0 ? sameTeam : (fallback.length > 0 ? fallback : basePool));
  }

  function handlePickPlayer(player) {
    const valid = getEligibleSlots(player.positions[0], slots, roster);
    const { stats, real: isRealStats } = getPlayerStats(player, squad?.team ?? '', squad?.era ?? '', squad?.city ?? '');
    const displayOvr = isRealStats
      ? (statsToOvr(stats, player.positions[0]) ?? player.overall)
      : player.overall;
    const enriched = {
      ...player,
      _color:  squad?.color  || '#ffffff',
      _accent: squad?.accent || '#aaaaaa',
      _year:   squad?.decade || '',
      _team:   squad?.team   || '',   // ← needed for logo lookup
      _era:    squad?.era    ? String(squad.era).replace('-era', '') : '',
      _ovr:    displayOvr,
    };
    setSelectedPlayer(enriched);
    setEligibleSlots(valid);
    // OL slots are interchangeable — auto-fill first available without prompting
    if (valid.length === 1 || player.positions[0] === 'OL') assignToSlot(valid[0], enriched);
    else setPhase('assign');
  }

  function assignToSlot(slotId, player = selectedPlayer) {
    if (!player) return;
    const newRoster = { ...roster, [slotId]: player };
    setRoster(newRoster);
    setSelectedPlayer(null);
    setEligibleSlots([]);
    setSquad(null);

    if (filledCount(newRoster) >= totalSlots) {
      // Daily Challenge: block sim if requirements not met
      if (challengeRules && !allRulesMet(newRoster, challengeRules)) {
        setPhase('rules-blocked');
        return;
      }
      setSimulating(true);
      const seed = Date.now();
      const eraMode = erasToSimEra(config.eras);
      startSimulation(newRoster, seed, eraMode, (results) => onFinish(newRoster, results));
    } else {
      setPhase('spin');
    }
  }

  function cancelAssign() {
    setSelectedPlayer(null);
    setEligibleSlots([]);
    setPhase('pick');
  }

  const squadPlayers = squad ? usablePlayersFromSquad(squad) : [];

  // Stable sort/shuffle — recalculated only when the squad changes, not on every re-render.
  // Blind mode uses a seeded PRNG (squad id → hash → LCG) so the order is always the
  // same for a given squad, even if React discards the memo cache.
  const displayPlayers = useMemo(() => {
    if (!squadPlayers.length) return [];
    if (showRatings) return [...squadPlayers].sort((a, b) => b.overall - a.overall);
    // Deterministic shuffle: same squad id → same order, never calls Math.random()
    const seed = seededShuffle.hash(squad?.id || 'x');
    return seededShuffle(squadPlayers, seed);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [squad?.id, showRatings]);

  return (
    <div className={styles.layout}>
      <aside className={styles.sidebar}>
        <div className={styles.sidebarHeader}>
          <h1 className={styles.logoSmall}>17<span>—</span>0</h1>
          <div className={styles.progressPill}>{totalFilled}/{totalSlots}</div>
        </div>

        <Field
          roster={roster}
          slots={slots}
          mode={config.mode}
          eligibleSlots={phase === 'assign' ? eligibleSlots : []}
          onSlotClick={phase === 'assign' ? assignToSlot : undefined}
        />

        <div className={styles.rosterList}>
          {slots.map(slot => {
            const player = roster[slot.id];
            const logoUrl = player?._team ? teamLogoUrl(player._team) : null;
            return (
              <div
                key={slot.id}
                className={`${styles.rosterRow} ${player ? styles.rosterRowFilled : ''}`}
                style={player ? {
                  // Left→right gradient: strong team tint on left, fades right
                  background: `linear-gradient(90deg, ${player._color}55 0%, ${player._color}1a 100%)`,
                  borderLeft: `3px solid ${player._color}ee`,
                } : undefined}
              >
                <span className={`pos-chip ${slot.posClass}`}>{slot.label}</span>

                {/* Team logo */}
                {logoUrl && (
                  <img
                    src={logoUrl}
                    alt={player._team}
                    className={styles.teamLogo}
                    onError={e => { e.target.style.display = 'none'; }}
                  />
                )}

                {player ? (
                  <span className={styles.rosterName}>
                    {player.name}
                  </span>
                ) : (
                  <span className={styles.rosterEmpty}>Empty</span>
                )}

                {/* Year badge — always white text so it's readable regardless of team color */}
                {player?._year && (
                  <span
                    className={styles.rosterYear}
                    style={{ background: player._color, color: '#fff' }}
                  >
                    {/* decade strings like '1970s' → '70s'; year strings like '2019' → '19 */}
                    {String(player._year).endsWith('s')
                      ? String(player._year).slice(-3)
                      : "'" + String(player._year).slice(-2)}
                  </span>
                )}

                {player && showRatings && (
                  <span className={styles.rosterOvr}>{player._ovr ?? player.overall}</span>
                )}
              </div>
            );
          })}
        </div>

        {/* ── Daily Challenge live rules panel ── */}
        {challengeRules && (() => {
          const validated = validateRules(roster, challengeRules);
          return (
            <div className={styles.challengePanel}>
              <div className={styles.challengePanelTitle}>⚡ REQUIREMENTS</div>
              {validated.map((rule, i) => (
                <div key={i} className={`${styles.challengeRule} ${rule.met ? styles.challengeRuleMet : ''}`}>
                  <span className={styles.challengeRuleIcon}>{rule.met ? '✅' : '❌'}</span>
                  <span className={styles.challengeRuleText}>{rule.label}</span>
                  {rule.progress && <span className={styles.challengeRuleProgress}>{rule.progress}</span>}
                </div>
              ))}
              {(() => {
                const budgetRule = challengeRules.find(r => r.type === 'BUDGET_CAP');
                if (!budgetRule) return null;
                return (
                  <div className={styles.challengeCost}>
                    🪙 Squad cost: <strong>{totalCost.toLocaleString()}</strong>
                  </div>
                );
              })()}
            </div>
          );
        })()}

        {rerollsLeft > 0 && (
          <div className={styles.rerollInfo}>Rerolls: <strong>{rerollsLeft}</strong></div>
        )}
      </aside>

      <main
        className={styles.main}
        style={squad ? {
          background: `radial-gradient(ellipse at 50% 0%, ${squad.color}40 0%, transparent 65%)`,
        } : undefined}
      >
        {(phase === 'spin' || spinning) && !simulating && (
          <div className={styles.spinSection}>
            <p className={styles.spinTitle}>SPIN FOR A SQUAD</p>
            <h2 className={styles.spinCount}>{remaining} position{remaining !== 1 ? 's' : ''} left to fill</h2>
            <div className={styles.slotDisplay}>
              <div className={styles.slotBox}>
                <span className={styles.slotBoxLabel}>TEAM</span>
                <span className={styles.slotBoxVal}>{spinning ? (spinLabel || '...') : '—'}</span>
              </div>
            </div>
            <button
              className={`${styles.spinBtn} ${spinning ? styles.spinBtnSpinning : ''}`}
              onClick={() => doSpin(false)}
              disabled={spinning}
            >
              {spinning ? 'Spinning...' : '🎰  Spin the Wheel'}
            </button>
          </div>
        )}

        {phase === 'pick' && squad && !spinning && !simulating && (
          <div key={squad.id} className={styles.pickSection}>
            <div className={styles.pickHeader}>
              <div>
                <p className={styles.pickHeaderSub}>SQUAD SPUN — PICK ONE PLAYER</p>
                <h2 className={styles.pickHeaderTeam}>
                  <span
                    className={styles.teamBadge}
                    style={{ background: squad.color, borderColor: squad.accent }}
                  >
                    {squad.team.startsWith(squad.city + ' ') ? squad.team : `${squad.city} ${squad.team}`}
                  </span>
                  <span className={styles.pickHeaderEra}> · {squad.decade}</span>
                </h2>
                <p className={styles.pickHeaderSub2}>Pick one player — you cannot return to this squad</p>
              </div>
              <div className={styles.pickHeaderActions}>
                {rerollsLeft > 0 && (
                  <button className={styles.rerollBtn} onClick={doTeamReroll}>
                    ↺ New Team ({rerollsLeft})
                  </button>
                )}
                {isMultiEraMode && eraReshufflesLeft > 0 && (
                  <button className={styles.rerollBtn} onClick={doEraRespin}>
                    🌀 {isAllEras ? 'New Era' : 'New Year'} ({eraReshufflesLeft})
                  </button>
                )}
              </div>
            </div>

            {squadPlayers.length === 0 ? (
              <div className={styles.noPlayers}>
                <p>No eligible players for your remaining slots from this squad.</p>
                <button className={styles.spinBtn} onClick={() => doSpin(false)}>Spin Again</button>
              </div>
            ) : (
              <div className={styles.playerList}>
                {displayPlayers.map((player, i) => {
                    const { stats, real: isRealStats } = getPlayerStats(player, squad.team, squad.era, squad.city ?? '');
                    const displayOvr = isRealStats
                      ? (statsToOvr(stats, player.positions[0]) ?? player.overall)
                      : player.overall;
                    return (
                      <button
                        key={player.name + i}
                        className={styles.playerRow}
                        onClick={() => handlePickPlayer(player)}
                        style={{ animationDelay: `${i * 0.045}s` }}
                      >
                        <div className={styles.playerOvr} style={{ background: showRatings ? ovrColor(displayOvr) : '#4b5563' }}>
                          {showRatings ? displayOvr : '?'}
                        </div>
                        <div className={styles.playerInfo}>
                          <span className={styles.playerName}>{player.name}</span>
                          {stats.length > 0 && (
                            <div className={styles.playerStats}>
                              {!isRealStats && <span className={styles.statEst}>est.</span>}
                              {stats.map(s => (
                                <span key={s.l} className={styles.statPill}>
                                  <span className={styles.statLabel}>{s.l}</span>
                                  <span className={styles.statVal}>{s.v}</span>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className={styles.playerPosTags}>
                          {player.positions.map(p => (
                            <span key={p} className={`pos-chip ${POS_COLOR_CLASS[p] || ''}`}>{p}</span>
                          ))}
                        </div>
                      </button>
                    );
                  })}
              </div>
            )}
          </div>
        )}

        {phase === 'assign' && selectedPlayer && eligibleSlots.length > 1 && !simulating && (
          <div className={styles.assignSection}>
            <h2 className={styles.assignTitle}>Choose a position</h2>
            <p className={styles.assignSub}>
              Where should <strong>{selectedPlayer.name}</strong> play?
            </p>
            <div className={styles.assignBtns}>
              {eligibleSlots.map(slotId => {
                const slot = slots.find(s => s.id === slotId);
                return (
                  <button key={slotId} className={styles.assignBtn} onClick={() => assignToSlot(slotId)}>
                    <span className={`pos-chip ${slot.posClass}`}>{slot.label}</span>
                    <span>{slot.fullLabel}</span>
                  </button>
                );
              })}
            </div>
            <button className={styles.cancelBtn} onClick={cancelAssign}>← Back to squad</button>
          </div>
        )}

        {phase === 'rules-blocked' && challengeRules && (() => {
          const validated = validateRules(roster, challengeRules);
          const failed = validated.filter(r => !r.met);
          return (
            <div className={styles.simulatingOverlay}>
              <div className={styles.simulatingEmoji}>❌</div>
              <p className={styles.simulatingText}>Requirements Not Met</p>
              <p className={styles.simulatingSub}>Fix these before you can simulate:</p>
              <div className={styles.blockedRules}>
                {failed.map((r, i) => (
                  <div key={i} className={styles.blockedRule}>{r.label}</div>
                ))}
              </div>
              <button className={styles.resetBtn} onClick={onReset}>
                ↺ Start Over
              </button>
            </div>
          );
        })()}

        {simulating && (
          <div className={styles.simulatingOverlay}>
            <div className={styles.simulatingEmoji}>🏈</div>
            <p className={styles.simulatingText}>Simulating Season…</p>
            <p className={styles.simulatingSub}>Running all 17 games + playoffs</p>
          </div>
        )}
      </main>
    </div>
  );
}

function ovrColor(ovr) {
  if (ovr >= 95) return '#d97706';
  if (ovr >= 90) return '#16a34a';
  if (ovr >= 85) return '#2563eb';
  if (ovr >= 80) return '#7c3aed';
  return '#4b5563';
}
