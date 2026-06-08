import { useState } from 'react';
import { getSavedTeams, deleteSavedTeam } from '../utils/savedTeams.js';
import styles from './SavedTeams.module.css';

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function RecordPill({ wins, losses, ties }) {
  const rec = ties > 0 ? `${wins}–${losses}–${ties}` : `${wins}–${losses}`;
  return <span className={styles.record}>{rec}</span>;
}

function TeamCard({ entry, onView, onDelete }) {
  const { narrative, wins, losses, ties, ovr, mode, madePlayoffs, savedAt } = entry;
  return (
    <div className={styles.card}>
      <div className={styles.cardTop}>
        <span className={styles.cardEmoji}>{narrative.emoji}</span>
        <div className={styles.cardInfo}>
          <span className={styles.cardTitle}>{narrative.title}</span>
          <span className={styles.cardMeta}>
            OVR {ovr} · {mode === 'pro' ? 'Pro' : 'Casual'} · {formatDate(savedAt)}
            {madePlayoffs && <span className={styles.playoffBadge}>🏈 Playoffs</span>}
          </span>
        </div>
        <RecordPill wins={wins} losses={losses} ties={ties} />
      </div>
      <div className={styles.cardActions}>
        <button className={styles.viewBtn} onClick={() => onView(entry)}>View Roster</button>
        <button className={styles.deleteBtn} onClick={() => onDelete(entry.id)}>✕</button>
      </div>
    </div>
  );
}

function RosterModal({ entry, onClose }) {
  const { roster, slots, narrative, wins, losses, ties } = entry;
  const rec = ties > 0 ? `${wins}–${losses}–${ties}` : `${wins}–${losses}`;

  const filledSlots = (slots || []).filter(s => roster?.[s.id]);

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <span>{narrative.emoji}</span>
          <h2 className={styles.modalTitle}>{rec} — {narrative.title.split('—')[1]?.trim() || narrative.title}</h2>
          <button className={styles.modalClose} onClick={onClose}>✕</button>
        </div>
        <div className={styles.rosterGrid}>
          {filledSlots.map(slot => {
            const p = roster[slot.id];
            return (
              <div key={slot.id} className={styles.rosterRow}>
                <span className={styles.rosterPos}>{slot.label}</span>
                <span className={styles.rosterName}>{p.name}</span>
                <span className={styles.rosterYear}>{p.year ? `'${String(p.year).slice(-2)}` : ''}</span>
                <span className={styles.rosterOvr}>{p.ovr}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function SavedTeams({ onBack }) {
  const [teams, setTeams]       = useState(() => getSavedTeams());
  const [viewing, setViewing]   = useState(null);

  function handleDelete(id) {
    deleteSavedTeam(id);
    setTeams(getSavedTeams());
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <button className={styles.back} onClick={onBack}>← Back</button>
        <h1 className={styles.heading}>My Teams</h1>
        <span className={styles.count}>{teams.length} saved</span>
      </header>

      {teams.length === 0 ? (
        <div className={styles.empty}>
          <span className={styles.emptyIcon}>🗂️</span>
          <p>No saved teams yet.</p>
          <p className={styles.emptySub}>After a season, hit <strong>Save Team</strong> to store it here.</p>
          <button className={styles.startBtn} onClick={onBack}>Start a Run →</button>
        </div>
      ) : (
        <div className={styles.list}>
          {teams.map(entry => (
            <TeamCard
              key={entry.id}
              entry={entry}
              onView={setViewing}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {viewing && (
        <RosterModal entry={viewing} onClose={() => setViewing(null)} />
      )}
    </div>
  );
}
