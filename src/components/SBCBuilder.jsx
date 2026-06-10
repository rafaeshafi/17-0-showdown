import { useState, useMemo } from 'react';
import { validateRules, allRulesMet } from '../utils/dailyChallenge.js';
import { getPlayersForSlot } from '../utils/playerPool.js';
import { simulateSeason } from '../utils/simulate.js';
import styles from './SBCBuilder.module.css';

const ERAS = ['1970s', '1980s', '1990s', '2000s', '2010s', '2020s'];

const ERA_SIM_MAP = {
  '1970s': '1970s', '1980s': '1980s', '1990s': '1990s',
  '2000s': '2000s', '2010s': '2010s-era', '2020s': '2020s-era',
};

function ovrColor(ovr) {
  if (ovr >= 95) return '#d97706';
  if (ovr >= 90) return '#16a34a';
  if (ovr >= 85) return '#2563eb';
  if (ovr >= 80) return '#7c3aed';
  return '#4b5563';
}

function filledCount(roster) {
  return Object.values(roster).filter(Boolean).length;
}

function startSim(roster, onDone) {
  const players = Object.values(roster).filter(Boolean);
  const eraCounts = {};
  for (const p of players) { eraCounts[p._era] = (eraCounts[p._era] || 0) + 1; }
  const dominant = Object.entries(eraCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '2010s';
  const eraMode = ERA_SIM_MAP[dominant] ?? 'modern';
  const seed = Date.now();

  let settled = false;
  function settle(data) { if (!settled) { settled = true; onDone(data); } }

  const fallback = setTimeout(() => {
    try { settle(simulateSeason(roster, null, seed, eraMode)); } catch {}
  }, 4000);

  try {
    const worker = new Worker(new URL('../utils/simulate.worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => { clearTimeout(fallback); worker.terminate(); settle(data); };
    worker.onerror  = () => { clearTimeout(fallback); worker.terminate();
      try { settle(simulateSeason(roster, null, seed, eraMode)); } catch {} };
    worker.postMessage({ roster, seed, eraMode });
  } catch {
    clearTimeout(fallback);
    requestAnimationFrame(() => {
      try { settle(simulateSeason(roster, null, seed, eraMode)); } catch {}
    });
  }
}

// ── Player picker ─────────────────────────────────────────────────────────────
function PlayerPicker({ slot, onPick, onCancel }) {
  const [query,      setQuery]      = useState('');
  const [eraFilter,  setEraFilter]  = useState('all');
  const [teamFilter, setTeamFilter] = useState('all');

  const pool = useMemo(() => getPlayersForSlot(slot), [slot.id]);

  // Teams available within the current era selection
  const teams = useMemo(() => {
    const src = eraFilter === 'all' ? pool : pool.filter(p => p.era === eraFilter);
    const seen = new Set();
    const list = [];
    for (const p of src) {
      if (!seen.has(p.team)) { seen.add(p.team); list.push(p.team); }
    }
    return list.sort((a, b) => a.localeCompare(b));
  }, [pool, eraFilter]);

  // Reset team when era changes (selected team may not exist in new era)
  function handleEraChange(era) {
    setEraFilter(era);
    setTeamFilter('all');
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return pool.filter(p => {
      if (eraFilter  !== 'all' && p.era  !== eraFilter)  return false;
      if (teamFilter !== 'all' && p.team !== teamFilter)  return false;
      if (q && !p.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [pool, query, eraFilter, teamFilter]);

  return (
    <div className={styles.picker}>
      <div className={styles.pickerHeader}>
        <div className={styles.pickerTitle}>
          Pick a <span className={`pos-chip pos-${slot.id.replace(/\d/g,'')}`}>{slot.label}</span>
        </div>
        <button className={styles.pickerClose} onClick={onCancel}>✕</button>
      </div>

      <div className={styles.pickerFilters}>
        <input
          className={styles.pickerSearch}
          placeholder="Search player…"
          value={query}
          onChange={e => setQuery(e.target.value)}
          autoFocus
        />
        <div className={styles.pickerSelectRow}>
          <select
            className={styles.pickerEraSelect}
            value={eraFilter}
            onChange={e => handleEraChange(e.target.value)}
          >
            <option value="all">All eras</option>
            {ERAS.map(e => <option key={e} value={e}>{e}</option>)}
          </select>
          <select
            className={styles.pickerTeamSelect}
            value={teamFilter}
            onChange={e => setTeamFilter(e.target.value)}
          >
            <option value="all">All teams</option>
            {teams.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>

      <div className={styles.pickerCount}>{filtered.length} players</div>

      <div className={styles.pickerList}>
        {filtered.slice(0, 120).map((p, i) => (
          <button
            key={`${p.name}-${p.era}-${i}`}
            className={styles.pickerRow}
            onClick={() => onPick(p)}
            style={{ borderLeft: `3px solid ${p.color}` }}
          >
            <span className={styles.pickerOvr} style={{ background: ovrColor(p.overall) }}>{p.overall}</span>
            <span className={styles.pickerName}>{p.name}</span>
            <span className={styles.pickerTeam}>{p.team}</span>
            <span className={styles.pickerEra}>{p.era}</span>
          </button>
        ))}
        {filtered.length > 120 && (
          <p className={styles.pickerMore}>Refine search to see more…</p>
        )}
      </div>
    </div>
  );
}

// ── Requirements list (shared between sidebar and mobile sheet) ────────────────
function RequirementsList({ validated }) {
  return (
    <>
      {validated.map((rule, i) => (
        <div key={i} className={`${styles.reqRow} ${rule.met ? styles.reqMet : ''}`}>
          <span className={styles.reqIcon}>{rule.met ? '✅' : '❌'}</span>
          <div className={styles.reqContent}>
            <span className={styles.reqLabel}>{rule.label}</span>
            {rule.progress && <span className={styles.reqProgress}>{rule.progress}</span>}
          </div>
        </div>
      ))}
    </>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function SBCBuilder({ slots, challengeRules, onFinish, onReset }) {
  const [roster,     setRoster]     = useState(() =>
    Object.fromEntries(slots.map(s => [s.id, null]))
  );
  const [activeSlot, setActiveSlot] = useState(null);
  const [simulating, setSimulating] = useState(false);
  const [reqOpen,    setReqOpen]    = useState(false);

  const totalSlots  = slots.length;
  const filled      = filledCount(roster);
  const validated   = validateRules(roster, challengeRules);
  const canSimulate = filled === totalSlots && allRulesMet(roster, challengeRules);
  const metCount    = validated.filter(r => r.met).length;
  const totalRules  = validated.length;
  const allMet      = metCount === totalRules;

  function handlePick(player) {
    if (!activeSlot) return;
    const enriched = {
      ...player,
      _era: player.era, _color: player.color,
      _accent: player.accent, _year: player.decade, _team: player.team,
    };
    setRoster({ ...roster, [activeSlot]: enriched });
    setActiveSlot(null);
  }

  function handleSimulate() {
    if (!canSimulate) return;
    setSimulating(true);
    startSim(roster, (results) => onFinish(roster, results));
  }

  function clearSlot(slotId, e) {
    e.stopPropagation();
    setRoster(r => ({ ...r, [slotId]: null }));
  }

  const currentSlot = activeSlot ? slots.find(s => s.id === activeSlot) : null;

  const simBtnText = simulating
    ? '🏈 Simulating…'
    : canSimulate
      ? '🏆 Simulate Season'
      : `${filled}/${totalSlots} filled — meet all requirements`;

  const slotGrid = (
    <div className={styles.slotGrid}>
      {slots.map(slot => {
        const player   = roster[slot.id];
        const isActive = activeSlot === slot.id;
        return (
          <button
            key={slot.id}
            className={`${styles.slotRow} ${player ? styles.slotFilled : ''} ${isActive ? styles.slotActive : ''}`}
            style={player ? { borderLeft: `3px solid ${player._color}`, background: `${player._color}18` } : undefined}
            onClick={() => setActiveSlot(slot.id)}
          >
            <span className={`pos-chip pos-${slot.posClass.replace('pos-','')}`}>{slot.label}</span>
            {player ? (
              <>
                <span className={styles.slotName}>{player.name}</span>
                <span className={styles.slotEra}>{player._era}</span>
                <span className={styles.slotOvr} style={{ color: ovrColor(player.overall) }}>{player.overall}</span>
                <button className={styles.slotClear} onClick={(e) => clearSlot(slot.id, e)}>✕</button>
              </>
            ) : (
              <span className={styles.slotEmpty}>+ Pick player</span>
            )}
          </button>
        );
      })}
    </div>
  );

  const simOverlayContent = (
    <div className={styles.simOverlay}>
      <div className={styles.simEmoji}>🏈</div>
      <p className={styles.simText}>Simulating Season…</p>
      <p className={styles.simSub}>Running 17 games + playoffs</p>
    </div>
  );

  return (
    <>
      {/* ═══════════════════════════════════════════════════════════════
          MOBILE LAYOUT  (max-width: 768px)
      ══════════════════════════════════════════════════════════════════ */}
      <div className={styles.mobileLayout}>

        {/* Fixed top bar */}
        <div className={styles.topBar}>
          <button className={styles.topBack} onClick={onReset}>←</button>
          <span className={styles.topLogo}>17<span>—</span>0</span>
          <span className={styles.topProgress}>{filled}/{totalSlots}</span>
          <button
            className={`${styles.topReqPill} ${allMet ? styles.topReqPillDone : ''}`}
            onClick={() => setReqOpen(o => !o)}
          >
            {metCount}/{totalRules} ✓
          </button>
        </div>

        {/* Scrollable slot body */}
        <div className={styles.mobileBody}>
          {slotGrid}
        </div>

        {/* Fixed bottom bar */}
        <div className={styles.bottomBar}>
          <button
            className={`${styles.bottomSimBtn} ${canSimulate ? styles.bottomSimBtnReady : ''}`}
            onClick={handleSimulate}
            disabled={!canSimulate || simulating}
          >
            {simBtnText}
          </button>
        </div>

        {/* Requirements bottom sheet */}
        {reqOpen && (
          <>
            <div className={styles.reqBackdrop} onClick={() => setReqOpen(false)} />
            <div className={styles.reqSheet}>
              <div className={styles.reqSheetHandle} />
              <div className={styles.reqSheetHeader}>
                <span className={styles.reqSheetTitle}>⚡ Requirements</span>
                <span className={`${styles.reqSheetBadge} ${allMet ? styles.reqSheetBadgeDone : ''}`}>
                  {metCount}/{totalRules} met
                </span>
              </div>
              <div className={styles.reqSheetList}>
                <RequirementsList validated={validated} />
              </div>
              <button className={styles.reqSheetClose} onClick={() => setReqOpen(false)}>Done</button>
            </div>
          </>
        )}

        {/* Player picker / sim — full-screen overlay */}
        {(currentSlot || simulating) && (
          <div className={styles.pickerOverlay}>
            {simulating ? simOverlayContent : (
              <PlayerPicker slot={currentSlot} onPick={handlePick} onCancel={() => setActiveSlot(null)} />
            )}
          </div>
        )}
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          DESKTOP LAYOUT  (min-width: 769px)
      ══════════════════════════════════════════════════════════════════ */}
      <div className={styles.desktopLayout}>

        {/* Left sidebar */}
        <aside className={styles.sidebar}>
          <div className={styles.sidebarHeader}>
            <h1 className={styles.logo}>17<span>—</span>0</h1>
            <div className={styles.progress}>{filled}/{totalSlots}</div>
          </div>

          {slotGrid}

          <div className={styles.requirements}>
            <div className={styles.reqTitle}>⚡ REQUIREMENTS</div>
            <RequirementsList validated={validated} />
          </div>

          <button
            className={`${styles.simBtn} ${canSimulate ? styles.simBtnReady : ''}`}
            onClick={handleSimulate}
            disabled={!canSimulate || simulating}
          >
            {simBtnText}
          </button>

          <button className={styles.resetBtn} onClick={onReset}>← Back to challenge</button>
        </aside>

        {/* Right main: picker / placeholder / sim */}
        <main className={styles.main}>
          {simulating ? simOverlayContent : currentSlot ? (
            <PlayerPicker slot={currentSlot} onPick={handlePick} onCancel={() => setActiveSlot(null)} />
          ) : (
            <div className={styles.placeholder}>
              <div className={styles.placeholderEmoji}>👈</div>
              <p className={styles.placeholderText}>Select a position slot to pick a player</p>
              <p className={styles.placeholderSub}>
                Browse all {totalSlots} positions. Meet every requirement. Win the Super Bowl.
              </p>
            </div>
          )}
        </main>
      </div>
    </>
  );
}
