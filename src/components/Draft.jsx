import { useState, useMemo } from 'react';
import { NFL_SQUADS } from '../data/players.js';
import { simulateSeason } from '../utils/simulate.js'; // kept as sync fallback
import { teamLogoUrl } from '../utils/logos.js';
import Field from './Field.jsx';
import styles from './Draft.module.css';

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
  if (!eras || eras.includes('all') || eras.length === 0) return NFL_SQUADS;
  return NFL_SQUADS.filter(s => eras.includes(s.era));
}

function pickRandomSquad(pool, exclude = []) {
  const available = pool.filter(s => !exclude.includes(s.id));
  if (available.length === 0) return pool[Math.floor(Math.random() * pool.length)];
  return available[Math.floor(Math.random() * available.length)];
}

function roundToHalf(n) { return Math.round(n * 2) / 2; }

function getPlayerStats(player) {
  const ovr = player.overall;
  const t  = Math.max(0, Math.min(1, (ovr - 75) / 24));
  const i  = (a, b) => Math.round(a + (b - a) * t);
  const f  = (a, b) => +(a + (b - a) * t).toFixed(1);
  const rh = (a, b) => roundToHalf(a + (b - a) * t);
  switch (player.positions[0]) {
    case 'QB': return [{l:'YDS',v:i(2600,4800)},{l:'TD',v:i(15,40)},{l:'INT',v:i(16,4)},{l:'RTG',v:f(76,117)}];
    case 'RB': return [{l:'CAR',v:i(120,310)},{l:'YDS',v:i(480,1580)},{l:'TD',v:i(3,15)},{l:'AVG',v:f(3.2,5.4)}];
    case 'WR': return [{l:'REC',v:i(30,108)},{l:'YDS',v:i(380,1540)},{l:'TD',v:i(2,14)}];
    case 'TE': return [{l:'REC',v:i(25,88)},{l:'YDS',v:i(250,1080)},{l:'TD',v:i(2,12)}];
    case 'OL': return [{l:'GMS',v:i(10,17)},{l:'SNPS',v:i(680,1080)}];
    case 'DL': return [{l:'SACKS',v:rh(2,15.5)},{l:'TKL',v:i(22,70)},{l:'TFL',v:i(4,22)}];
    case 'LB': return [{l:'TKL',v:i(55,142)},{l:'SACKS',v:rh(0.5,9)},{l:'INT',v:i(0,5)}];
    case 'CB': return [{l:'INT',v:i(0,8)},{l:'PBU',v:i(4,21)},{l:'TKL',v:i(30,78)}];
    case 'S':  return [{l:'TKL',v:i(50,128)},{l:'INT',v:i(0,7)},{l:'PBU',v:i(3,16)}];
    case 'K':  return [{l:'FG%',v:`${i(70,96)}%`},{l:'LNG',v:i(42,62)},{l:'PTS',v:i(60,142)}];
    default:   return [];
  }
}

// ── Run simulation off the main thread (Web Worker) ───────────────────────────
function startSimulation(roster, seed, onDone) {
  // Guard so onDone is called exactly once even if both worker and fallback fire
  let settled = false;
  function settle(data) {
    if (settled) return;
    settled = true;
    onDone(data);
  }

  // Hard timeout: if the worker doesn't post back within 4 s, run synchronously.
  // (With the homeSet bug fixed this path should never trigger, but it's a safety net.)
  const fallback = setTimeout(() => {
    try { settle(simulateSeason(roster, null, seed)); }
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
      try { settle(simulateSeason(roster, null, seed)); }
      catch (e) { console.error('Simulation sync error:', e); }
    };
    worker.postMessage({ roster, seed });
  } catch {
    clearTimeout(fallback);
    // Worker not available — yield one frame so the UI paints, then run sync
    requestAnimationFrame(() => {
      try { settle(simulateSeason(roster, null, seed)); }
      catch (e) { console.error('Simulation rAF error:', e); }
    });
  }
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function Draft({ config, slots, roster, setRoster, rerollsLeft, setRerollsLeft, onFinish }) {
  const [phase, setPhase]               = useState('spin');
  const [spinning, setSpinning]         = useState(false);
  const [squad, setSquad]               = useState(null);
  const [spinLabel, setSpinLabel]       = useState('');
  const [usedSquads, setUsedSquads]     = useState([]);
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [eligibleSlots, setEligibleSlots]   = useState([]);
  const [simulating, setSimulating]     = useState(false);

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

  function doSpin(isReroll = false) {
    if (spinning) return;
    if (isReroll && rerollsLeft <= 0) return;
    if (isReroll) setRerollsLeft(r => r - 1);
    setSpinning(true); setPhase('spin');
    setSelectedPlayer(null); setSquad(null);

    const pool = getEraPool(config.eras);
    let step = 0;
    const interval = setInterval(() => {
      const rand = pool[Math.floor(Math.random() * pool.length)];
      setSpinLabel(`${rand.city} ${rand.decade}`);
      step++;
      if (step >= 8) {
        clearInterval(interval);
        const chosen = pickRandomSquad(pool, usedSquads);
        setSquad(chosen);
        setSpinLabel('');
        setUsedSquads(prev => [...prev, chosen.id]);
        setSpinning(false);
        setPhase('pick');
      }
    }, 100);
  }

  function handlePickPlayer(player) {
    const valid = getEligibleSlots(player.positions[0], slots, roster);
    const enriched = {
      ...player,
      _color:  squad?.color  || '#ffffff',
      _accent: squad?.accent || '#aaaaaa',
      _year:   squad?.decade || '',
      _team:   squad?.team   || '',   // ← needed for logo lookup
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
      setSimulating(true);
      const seed = Date.now();
      startSimulation(newRoster, seed, (results) => onFinish(newRoster, results));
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
  // Without this, Math.random() in the blind-mode comparator fires on every hover/state
  // update, causing the list to visibly reorder while the user is looking at it.
  const displayPlayers = useMemo(() => {
    if (!squadPlayers.length) return [];
    return showRatings
      ? [...squadPlayers].sort((a, b) => b.overall - a.overall)
      : [...squadPlayers].sort(() => Math.random() - 0.5);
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
                    '{String(player._year).slice(-2)}
                  </span>
                )}

                {player && showRatings && (
                  <span className={styles.rosterOvr}>{player.overall}</span>
                )}
              </div>
            );
          })}
        </div>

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
              {rerollsLeft > 0 && (
                <button className={styles.rerollBtn} onClick={() => doSpin(true)}>
                  🔄 Reroll ({rerollsLeft})
                </button>
              )}
            </div>

            {squadPlayers.length === 0 ? (
              <div className={styles.noPlayers}>
                <p>No eligible players for your remaining slots from this squad.</p>
                <button className={styles.spinBtn} onClick={() => doSpin(false)}>Spin Again</button>
              </div>
            ) : (
              <div className={styles.playerList}>
                {displayPlayers.map((player, i) => {
                    const stats = getPlayerStats(player);
                    return (
                      <button
                        key={player.name + i}
                        className={styles.playerRow}
                        onClick={() => handlePickPlayer(player)}
                        style={{ animationDelay: `${i * 0.045}s` }}
                      >
                        <div className={styles.playerOvr} style={{ background: showRatings ? ovrColor(player.overall) : '#4b5563' }}>
                          {showRatings ? player.overall : '?'}
                        </div>
                        <div className={styles.playerInfo}>
                          <span className={styles.playerName}>{player.name}</span>
                          {stats.length > 0 && (
                            <div className={styles.playerStats}>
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
