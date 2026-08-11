import { useState, useEffect } from 'react';
import { getSavedTeams, deleteSavedTeam, renameSavedTeam } from '../utils/savedTeams.js';
import { useAuth } from '../hooks/useAuth.jsx';
import { getCloudSavedTeams, deleteTeamCloud, renameTeamCloud } from '../utils/savedTeamsCloud.js';
import { getSeasonNarrative } from '../utils/simulate.js';
import styles from './SavedTeams.module.css';

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function ovrColor(ovr) {
  if (ovr >= 95) return '#d97706';
  if (ovr >= 90) return '#16a34a';
  if (ovr >= 85) return '#2563eb';
  if (ovr >= 80) return '#7c3aed';
  return '#4b5563';
}

// ── Era helpers ───────────────────────────────────────────────────────────────
function getEraKey(config) {
  const eras = config?.eras;
  if (!eras || eras.length === 0 || eras.includes('all')) return 'all-eras';
  if (eras.includes('2010s') || eras.includes('2020s')) return 'modern';
  return eras[0]; // '1970s', '1980s', '1990s', '2000s', '2010s-era', '2020s-era'
}

const ERA_LABEL = {
  'all-eras':  'All Eras',
  'modern':    '2010 – Present',
  '2020s-era': '2020s',
  '2010s-era': '2010s',
  '2000s':     '2000s',
  '1990s':     '1990s',
  '1980s':     '1980s',
  '1970s':     '1970s',
};

// Ordered for display in the filter bar
const ERA_ORDER = ['modern', '2020s-era', '2010s-era', '2000s', '1990s', '1980s', '1970s', 'all-eras'];

// ── Position groupings ────────────────────────────────────────────────────────
const OFFENSE_LABELS = new Set(['QB', 'RB', 'WR', 'TE', 'OL']);
const DEFENSE_LABELS = new Set(['EDGE', 'DT', 'DL', 'LB', 'CB', 'S']);
const SPECIAL_LABELS = new Set(['K', 'P']);

function groupSlots(filledSlots) {
  const offense = filledSlots.filter(s => OFFENSE_LABELS.has(s.label));
  const defense = filledSlots.filter(s => DEFENSE_LABELS.has(s.label));
  const special  = filledSlots.filter(s => SPECIAL_LABELS.has(s.label));
  return [
    { label: 'OFFENSE', slots: offense },
    { label: 'DEFENSE', slots: defense },
    { label: 'SPECIAL TEAMS', slots: special },
  ].filter(g => g.slots.length > 0);
}

// ── Playoff round helpers ─────────────────────────────────────────────────────
const ROUND_ORDER = ['wildcard', 'divisional', 'confChamp', 'superBowl'];

/**
 * Normalises a cloud saved_teams row to match the local savedTeams shape
 * that TeamCard and RosterModal expect.
 */
function normalizeCloudTeam(t) {
  const wins   = t.wins   ?? 0;
  const losses = t.losses ?? 0;
  const ties   = t.ties   ?? 0;
  return {
    ...t,
    savedAt:       t.saved_at ?? new Date().toISOString(),
    madePlayoffs:  t.made_playoffs  ?? false,
    wonSuperBowl:  t.won_super_bowl ?? false,
    narrative:     getSeasonNarrative(wins, losses, ties),
    playoffRun:    null,
  };
}

function getPlayoffRounds(entry) {
  if (entry.playoffRun && Object.keys(entry.playoffRun).length > 0) {
    return ROUND_ORDER
      .filter(k => entry.playoffRun[k])
      .map(k => {
        const r = entry.playoffRun[k];
        return {
          label: r.roundLabel,
          emoji: r.roundEmoji,
          opponent: r.opponent,
          teamScore: r.teamScore,
          oppScore: r.oppScore,
          result: r.result,
        };
      });
  }
  return (entry.results?.playoffs?.rounds || [])
    .filter(r => !r.bye)
    .map(r => ({
      label: r.round,
      emoji: '🏈',
      opponent: r.opponent,
      teamScore: r.teamScore,
      oppScore: r.oppScore,
      result: r.result,
    }));
}

// ── Card ──────────────────────────────────────────────────────────────────────
function TeamCard({ entry, onView, onDelete, onRename }) {
  const { narrative, wins, losses, ties, ovr, mode, madePlayoffs, wonSuperBowl, savedAt, name } = entry;
  const rec    = ties > 0 ? `${wins}–${losses}–${ties}` : `${wins}–${losses}`;
  const eraKey = getEraKey(entry.config);
  const eraLbl = ERA_LABEL[eraKey] || eraKey;

  const [editing, setEditing] = useState(false);
  const [draft,   setDraft]   = useState(name ?? '');

  function commit() {
    setEditing(false);
    if ((draft.trim() || null) !== (name ?? null)) onRename(entry.id, draft);
  }

  return (
    <div className={styles.card}>
      <div className={styles.cardTop}>
        <span className={styles.cardEmoji}>{narrative.emoji}</span>
        <div className={styles.cardInfo}>
          {editing ? (
            <input
              className={styles.nameInput}
              value={draft}
              maxLength={40}
              autoFocus
              placeholder="Name your squad"
              onChange={e => setDraft(e.target.value)}
              onBlur={commit}
              onKeyDown={e => {
                if (e.key === 'Enter')  commit();
                if (e.key === 'Escape') { setDraft(name ?? ''); setEditing(false); }
              }}
            />
          ) : (
            <span className={styles.cardTitle}>{name || narrative.title}</span>
          )}
          <span className={styles.cardMeta}>
            OVR {ovr} · {mode === 'pro' ? 'Pro' : 'Casual'} · {formatDate(savedAt)}
            <span className={styles.eraBadge}>{eraLbl}</span>
            {wonSuperBowl && <span className={`${styles.playoffBadge} ${styles.sbBadge}`}>🏆 Champions</span>}
            {madePlayoffs && !wonSuperBowl && <span className={styles.playoffBadge}>🏈 Playoffs</span>}
          </span>
        </div>
        <span className={styles.record}>{rec}</span>
      </div>
      <div className={styles.cardActions}>
        <button className={styles.viewBtn} onClick={() => onView(entry)}>View Roster</button>
        <button
          className={styles.renameBtn}
          onClick={() => { setDraft(name ?? ''); setEditing(true); }}
          title={name ? 'Rename team' : 'Name this team'}
        >
          ✏️
        </button>
        <button className={styles.deleteBtn} onClick={() => onDelete(entry.id)}>✕</button>
      </div>
    </div>
  );
}

// ── Modal ─────────────────────────────────────────────────────────────────────
function RosterModal({ entry, onClose }) {
  const { roster, slots, narrative, wins, losses, ties } = entry;
  const rec = ties > 0 ? `${wins}–${losses}–${ties}` : `${wins}–${losses}`;

  const filledSlots  = (slots || []).filter(s => roster?.[s.id]);
  const groups       = groupSlots(filledSlots);
  const playoffRounds = getPlayoffRounds(entry);
  const wonSuperBowl = entry.wonSuperBowl ?? entry.results?.playoffs?.wonSuperBowl;
  const madePlayoffs = entry.madePlayoffs ?? entry.results?.playoffs?.madePlayoffs;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className={styles.modalHeader}>
          <span className={styles.modalEmoji}>{narrative.emoji}</span>
          <div className={styles.modalHeadingGroup}>
            <h2 className={styles.modalTitle}>
              {entry.name || narrative.title.split('—')[1]?.trim() || narrative.title}
            </h2>
            <span className={styles.modalRecord}>{rec}</span>
          </div>
          <button className={styles.modalClose} onClick={onClose}>✕</button>
        </div>

        {/* Playoff run */}
        {madePlayoffs && playoffRounds.length > 0 && (
          <div className={styles.playoffSection}>
            <div className={styles.sectionLabel}>
              {wonSuperBowl ? '🏆 SUPER BOWL CHAMPIONS' : '🏈 PLAYOFF RUN'}
            </div>
            <div className={styles.playoffRounds}>
              {playoffRounds.map((r, i) => (
                <div
                  key={i}
                  className={`${styles.playoffRound} ${r.result === 'W' ? styles.playoffWin : styles.playoffLoss}`}
                >
                  <span className={styles.playoffResultBadge}>{r.result === 'W' ? 'W' : 'L'}</span>
                  <span className={styles.playoffRoundName}>{r.label}</span>
                  <span className={styles.playoffScore}>{r.teamScore}–{r.oppScore}</span>
                  <span className={styles.playoffOpp}>vs {r.opponent}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Roster grouped by unit */}
        {groups.map(group => (
          <div key={group.label} className={styles.rosterGroup}>
            <div className={styles.sectionLabel}>{group.label}</div>
            <div className={styles.rosterGrid}>
              {group.slots.map(slot => {
                const p       = roster[slot.id];
                const teamName = p?._team || '';
                const year     = p?._year ? `'${String(p._year).slice(-2)}` : '';
                const ovr      = p?.overall ?? p?.ovr;
                return (
                  <div
                    key={slot.id}
                    className={styles.rosterRow}
                    style={p?._color ? { borderLeft: `3px solid ${p._color}cc` } : undefined}
                  >
                    <span className={`pos-chip ${slot.posClass || ''}`}>{slot.label}</span>
                    <div className={styles.rosterPlayerInfo}>
                      <span className={styles.rosterName}>{p?.name}</span>
                      {teamName && (
                        <span className={styles.rosterTeam}>
                          {teamName}{year ? ` ${year}` : ''}
                        </span>
                      )}
                    </div>
                    {ovr != null && (
                      <span className={styles.rosterOvr} style={{ color: ovrColor(ovr) }}>
                        {ovr}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function SavedTeams({ onBack }) {
  const { user } = useAuth();

  const [teams, setTeams]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [viewing, setViewing]     = useState(null);
  const [eraFilter, setEraFilter] = useState('all');

  // Load teams from cloud (signed-in) or localStorage (guest)
  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      if (user) {
        const cloud = await getCloudSavedTeams(user.id);
        if (!cancelled) setTeams(cloud.map(normalizeCloudTeam));
      } else {
        if (!cancelled) setTeams(getSavedTeams());
      }
      if (!cancelled) setLoading(false);
    }
    load();
    return () => { cancelled = true; };
  }, [user?.id]);

  // Build the filter pill list from only the eras that actually appear in saved teams
  const presentEraKeys = [...new Set(teams.map(t => getEraKey(t.config)))];
  const eraOptions = ERA_ORDER.filter(k => presentEraKeys.includes(k));

  const filtered = eraFilter === 'all'
    ? teams
    : teams.filter(t => getEraKey(t.config) === eraFilter);

  async function handleDelete(id) {
    if (user) {
      await deleteTeamCloud(user.id, id);
      setTeams(prev => prev.filter(t => t.id !== id));
    } else {
      deleteSavedTeam(id);
      setTeams(getSavedTeams());
    }
  }

  async function handleRename(id, name) {
    const clean = name.trim() || null;
    setTeams(prev => prev.map(t => (t.id === id ? { ...t, name: clean } : t)));
    if (user) await renameTeamCloud(user.id, id, name);
    else      renameSavedTeam(id, name);
  }

  if (loading) {
    return (
      <div className={styles.page}>
        <header className={styles.header}>
          <button className={styles.back} onClick={onBack}>← Back</button>
          <h1 className={styles.heading}>My Teams</h1>
        </header>
        <div className={styles.empty}>
          <p>Loading…</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <button className={styles.back} onClick={onBack}>← Back</button>
        <h1 className={styles.heading}>My Teams</h1>
        <span className={styles.count}>{filtered.length}{eraFilter !== 'all' ? ` / ${teams.length}` : ''} saved</span>
      </header>

      {/* Era filter — only shown when multiple eras are present */}
      {eraOptions.length > 1 && (
        <div className={styles.filterBar}>
          <button
            className={`${styles.filterBtn} ${eraFilter === 'all' ? styles.filterBtnActive : ''}`}
            onClick={() => setEraFilter('all')}
          >
            All
          </button>
          {eraOptions.map(k => (
            <button
              key={k}
              className={`${styles.filterBtn} ${eraFilter === k ? styles.filterBtnActive : ''}`}
              onClick={() => setEraFilter(k)}
            >
              {ERA_LABEL[k] || k}
            </button>
          ))}
        </div>
      )}

      {teams.length === 0 ? (
        <div className={styles.empty}>
          <span className={styles.emptyIcon}>🗂️</span>
          <p>No saved teams yet.</p>
          <p className={styles.emptySub}>After a season, hit <strong>Save Team</strong> to store it here.</p>
          <button className={styles.startBtn} onClick={onBack}>Start a Run →</button>
        </div>
      ) : filtered.length === 0 ? (
        <div className={styles.empty}>
          <span className={styles.emptyIcon}>🗂️</span>
          <p>No {ERA_LABEL[eraFilter] || eraFilter} teams saved yet.</p>
          <button className={styles.startBtn} onClick={() => setEraFilter('all')}>Show All</button>
        </div>
      ) : (
        <div className={styles.list}>
          {filtered.map(entry => (
            <TeamCard
              key={entry.id}
              entry={entry}
              onView={setViewing}
              onDelete={handleDelete}
              onRename={handleRename}
            />
          ))}
        </div>
      )}

      {viewing && <RosterModal entry={viewing} onClose={() => setViewing(null)} />}
    </div>
  );
}
