/**
 * Shared drafting phase for OnlineMatch and VsBot.
 * Uses SBCBuilder styles so it looks identical to the squad-building challenge.
 */
import { useState, useMemo } from 'react';
import { getPlayersForSlot } from '../utils/playerPool.js';
import { SLOTS_CASUAL } from '../data/schemes.js';
import sbcStyles from './SBCBuilder.module.css';
import styles    from './OnlineMatch.module.css';

const ERAS = ['1970s','1980s','1990s','2000s','2010s','2020s'];

function ovrColor(o) {
  if (o >= 95) return '#d97706';
  if (o >= 90) return '#16a34a';
  if (o >= 85) return '#2563eb';
  if (o >= 80) return '#7c3aed';
  return '#4b5563';
}

// ── Player Picker (era + team filters — identical to SBCBuilder) ──────────────
function PlayerPicker({ slot, onPick, onCancel }) {
  const [query,      setQuery]      = useState('');
  const [eraFilter,  setEraFilter]  = useState('all');
  const [teamFilter, setTeamFilter] = useState('all');

  const pool  = useMemo(() => getPlayersForSlot(slot), [slot.id]);// eslint-disable-line react-hooks/exhaustive-deps

  const teams = useMemo(() => {
    const src = eraFilter === 'all' ? pool : pool.filter(p => p.era === eraFilter);
    const seen = new Set(); const list = [];
    for (const p of src) { if (!seen.has(p.team)) { seen.add(p.team); list.push(p.team); } }
    return list.sort((a, b) => a.localeCompare(b));
  }, [pool, eraFilter]);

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
    <div className={sbcStyles.picker}>
      <div className={sbcStyles.pickerHeader}>
        <div className={sbcStyles.pickerTitle}>
          Pick a <span className={`pos-chip pos-${slot.posClass.replace('pos-','')}`}>{slot.label}</span>
        </div>
        <button className={sbcStyles.pickerClose} onClick={onCancel}>✕</button>
      </div>
      <div className={sbcStyles.pickerFilters}>
        <input
          className={sbcStyles.pickerSearch}
          placeholder="Search player…"
          value={query}
          onChange={e => setQuery(e.target.value)}
          autoFocus
        />
        <div className={sbcStyles.pickerSelectRow}>
          <select className={sbcStyles.pickerEraSelect} value={eraFilter}
            onChange={e => { setEraFilter(e.target.value); setTeamFilter('all'); }}>
            <option value="all">All eras</option>
            {ERAS.map(e => <option key={e} value={e}>{e}</option>)}
          </select>
          <select className={sbcStyles.pickerTeamSelect} value={teamFilter}
            onChange={e => setTeamFilter(e.target.value)}>
            <option value="all">All teams</option>
            {teams.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>
      <div className={sbcStyles.pickerCount}>{filtered.length} players</div>
      <div className={sbcStyles.pickerList}>
        {filtered.slice(0, 120).map((p, i) => (
          <button key={`${p.name}-${p.era}-${i}`} className={sbcStyles.pickerRow}
            onClick={() => onPick(p)} style={{ borderLeft: `3px solid ${p.color}` }}>
            <span className={sbcStyles.pickerOvr} style={{ background: ovrColor(p.overall) }}>{p.overall}</span>
            <span className={sbcStyles.pickerName}>{p.name}</span>
            <span className={sbcStyles.pickerTeam}>{p.team}</span>
            <span className={sbcStyles.pickerEra}>{p.era}</span>
          </button>
        ))}
        {filtered.length > 120 && <p className={sbcStyles.pickerMore}>Refine search to see more…</p>}
      </div>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────
/**
 * Props:
 *   roster / setRoster — player map keyed by slot id
 *   rules              — requirement rules array (may be empty)
 *   validated          — already-computed validateRules result
 *   timeLeft           — seconds remaining
 *   timerUrgent        — boolean (< 30 s)
 *   username           — current user's display name
 *   opponentName       — opponent's display name
 *   isWaiting          — true when roster locked, waiting for opponent
 *   onReady            — callback: user clicked Ready
 */
export default function MatchDraft({
  roster, setRoster, rules = [], validated = [],
  timeLeft, timerUrgent,
  username, opponentName,
  isWaiting, onReady, onQuit,
}) {
  const [activeSlot, setActiveSlot] = useState(null);
  const [reqOpen,    setReqOpen]    = useState(false);

  const allMet     = validated.every(r => r.met);
  const metCount   = validated.filter(r => r.met).length;
  const filled     = SLOTS_CASUAL.filter(s => roster[s.id]).length;
  const isAllFilled = filled === SLOTS_CASUAL.length;

  const mm = Math.floor(timeLeft / 60).toString().padStart(2,'0');
  const ss = (timeLeft % 60).toString().padStart(2,'0');

  function handlePick(player) {
    setRoster(r => ({
      ...r,
      [activeSlot.id]: {
        ...player, _era: player.era, _color: player.color,
        _accent: player.accent, _year: player.decade, _team: player.team,
      },
    }));
    setActiveSlot(null);
  }

  function clearSlot(slotId, e) {
    e.stopPropagation();
    setRoster(r => ({ ...r, [slotId]: null }));
  }

  const hasRules   = rules.length > 0;
  const readyLabel = isWaiting
    ? `✅ Locked — waiting for ${opponentName}…`
    : !isAllFilled ? `${filled}/12 filled`
    : hasRules && !allMet ? `⚠️ ${metCount}/${rules.length} requirements not met`
    : '✅ Lock Roster & Ready!';

  const SlotGrid = (
    <div className={sbcStyles.slotGrid}>
      {SLOTS_CASUAL.map(slot => {
        const player = roster[slot.id];
        const cls = `${sbcStyles.slotRow} ${player ? sbcStyles.slotFilled : ''} ${activeSlot?.id === slot.id ? sbcStyles.slotActive : ''}`;
        return (
          <button key={slot.id} className={cls}
            style={player ? { borderLeft: `3px solid ${player._color || player.color || '#666'}`, background: `${player._color || player.color || '#666'}18` } : undefined}
            onClick={() => !isWaiting && setActiveSlot(slot)}>
            <span className={`pos-chip pos-${slot.posClass.replace('pos-','')}`}>{slot.label}</span>
            {player ? (
              <>
                <span className={sbcStyles.slotName}>{player.name}</span>
                <span className={sbcStyles.slotEra}>{player._era || player.era}</span>
                <span className={sbcStyles.slotOvr} style={{ color: ovrColor(player.overall) }}>{player.overall}</span>
                {!isWaiting && <button className={sbcStyles.slotClear} onClick={e => clearSlot(slot.id, e)}>✕</button>}
              </>
            ) : (
              <span className={sbcStyles.slotEmpty}>+ Pick player</span>
            )}
          </button>
        );
      })}
    </div>
  );

  const ReqList = validated.map((rule, i) => (
    <div key={i} className={`${sbcStyles.reqRow} ${rule.met ? sbcStyles.reqMet : ''}`}>
      <span className={sbcStyles.reqIcon}>{rule.met ? '✅' : '❌'}</span>
      <div className={sbcStyles.reqContent}>
        <span className={sbcStyles.reqLabel}>{rule.label}</span>
        {rule.progress && <span className={sbcStyles.reqProgress}>{rule.progress}</span>}
      </div>
    </div>
  ));

  return (
    <>
      {/* ── Mobile ── */}
      <div className={sbcStyles.mobileLayout}>
        <div className={`${sbcStyles.topBar} ${styles.matchTopBar}`}>
          {onQuit && (
            <button className={sbcStyles.topBack} onClick={onQuit} title="Quit">←</button>
          )}
          <div className={styles.matchVs}>
            <span className={styles.myName}>{username}</span>
            <span className={styles.vs}>VS</span>
            <span className={styles.oppName}>{opponentName}</span>
          </div>
          <span className={sbcStyles.topProgress}>{filled}/12</span>
          {rules.length > 0 && (
            <button className={`${sbcStyles.topReqPill} ${allMet ? sbcStyles.topReqPillDone : ''}`}
              onClick={() => setReqOpen(o => !o)}>
              {metCount}/{rules.length} ✓
            </button>
          )}
          <div className={`${styles.timer} ${timerUrgent ? styles.timerUrgent : ''}`}>{mm}:{ss}</div>
        </div>

        {isWaiting && <div className={styles.waitingBanner}>✅ Roster locked! Waiting for {opponentName}…</div>}

        <div className={sbcStyles.mobileBody}>{SlotGrid}</div>

        <div className={sbcStyles.bottomBar}>
          <button
            className={`${sbcStyles.bottomSimBtn} ${isAllFilled && !isWaiting && (!hasRules || allMet) ? sbcStyles.bottomSimBtnReady : ''}`}
            disabled={!isAllFilled || isWaiting || (hasRules && !allMet)}
            onClick={onReady}
          >{readyLabel}</button>
        </div>

        {reqOpen && rules.length > 0 && (
          <>
            <div className={sbcStyles.reqBackdrop} onClick={() => setReqOpen(false)} />
            <div className={sbcStyles.reqSheet}>
              <div className={sbcStyles.reqSheetHandle} />
              <div className={sbcStyles.reqSheetHeader}>
                <span className={sbcStyles.reqSheetTitle}>⚡ Requirements</span>
                <span className={`${sbcStyles.reqSheetBadge} ${allMet ? sbcStyles.reqSheetBadgeDone : ''}`}>{metCount}/{rules.length} met</span>
              </div>
              <div className={sbcStyles.reqSheetList}>{ReqList}</div>
              <button className={sbcStyles.reqSheetClose} onClick={() => setReqOpen(false)}>Done</button>
            </div>
          </>
        )}

        {activeSlot && !isWaiting && (
          <div className={sbcStyles.pickerOverlay}>
            <PlayerPicker slot={activeSlot} onPick={handlePick} onCancel={() => setActiveSlot(null)} />
          </div>
        )}
      </div>

      {/* ── Desktop ── */}
      <div className={sbcStyles.desktopLayout}>
        <aside className={sbcStyles.sidebar}>
          <div className={sbcStyles.sidebarHeader}>
            <div className={styles.matchVs} style={{ flexDirection:'column', alignItems:'flex-start', gap:2 }}>
              <span style={{ fontSize:11, color:'rgba(255,255,255,0.35)', fontWeight:700, letterSpacing:'0.08em' }}>VS</span>
              <span className={styles.myName} style={{ fontSize:15 }}>{username}</span>
              <span className={styles.oppName} style={{ fontSize:14 }}>{opponentName}</span>
            </div>
            <div className={`${styles.timer} ${timerUrgent ? styles.timerUrgent : ''}`} style={{ fontSize:26 }}>{mm}:{ss}</div>
          </div>
          {SlotGrid}
          {rules.length > 0 && (
            <div className={sbcStyles.requirements}>
              <div className={sbcStyles.reqTitle}>⚡ REQUIREMENTS</div>
              {ReqList}
            </div>
          )}
          <button
            className={`${sbcStyles.simBtn} ${isAllFilled && !isWaiting && (!hasRules || allMet) ? sbcStyles.simBtnReady : ''}`}
            disabled={!isAllFilled || isWaiting || (hasRules && !allMet)}
            onClick={onReady}
          >{readyLabel}</button>
          {onQuit && (
            <button className={styles.quitLink} onClick={onQuit}>✕ Quit match</button>
          )}
        </aside>
        <main className={sbcStyles.main}>
          {isWaiting ? (
            <div className={sbcStyles.placeholder}>
              <div className={sbcStyles.placeholderEmoji}>⏳</div>
              <p className={sbcStyles.placeholderText}>Waiting for {opponentName}…</p>
            </div>
          ) : activeSlot ? (
            <PlayerPicker slot={activeSlot} onPick={handlePick} onCancel={() => setActiveSlot(null)} />
          ) : isAllFilled && (!hasRules || allMet) ? (
            <div className={sbcStyles.placeholder}>
              <div className={sbcStyles.placeholderEmoji}>✅</div>
              <p className={sbcStyles.placeholderText}>Roster complete!</p>
              <p className={sbcStyles.placeholderSub}>Press <strong>Lock Roster &amp; Ready!</strong> in the sidebar to start the match</p>
            </div>
          ) : isAllFilled ? (
            <div className={sbcStyles.placeholder}>
              <div className={sbcStyles.placeholderEmoji}>⚠️</div>
              <p className={sbcStyles.placeholderText}>Requirements not met</p>
              <p className={sbcStyles.placeholderSub}>{metCount}/{rules.length} met — fix your squad before locking in</p>
            </div>
          ) : (
            <div className={sbcStyles.placeholder}>
              <div className={sbcStyles.placeholderEmoji}>👈</div>
              <p className={sbcStyles.placeholderText}>Select a slot to pick a player</p>
              <p className={sbcStyles.placeholderSub}>{filled}/12 filled · {rules.length ? `${metCount}/${rules.length} reqs met` : 'No requirements'}</p>
            </div>
          )}
        </main>
      </div>
    </>
  );
}
