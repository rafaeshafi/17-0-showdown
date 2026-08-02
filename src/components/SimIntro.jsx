/**
 * Full-screen team reveal shown before the first game is simulated.
 * Both rosters animate in side-by-side, staggered per slot.
 * Calls onDone() after the last player appears + a short hold.
 */
import { useEffect, useState } from 'react';
import { SLOTS_CASUAL } from '../data/schemes.js';
import styles from './OnlineMatch.module.css';

const STAGGER_MS = 110;
const HOLD_MS    = 1100;

function ovrColor(o) {
  if (o >= 95) return '#d97706';
  if (o >= 90) return '#16a34a';
  if (o >= 85) return '#2563eb';
  if (o >= 80) return '#7c3aed';
  return '#4b5563';
}

export default function SimIntro({ myRoster, oppRoster, username, opponentName, onDone }) {
  const [visible, setVisible] = useState(0);
  const total = SLOTS_CASUAL.length;
  const done  = visible >= total;

  // Strip robot emoji for the team-label
  const oppLabel = opponentName.replace(' 🤖', '');

  useEffect(() => {
    if (!done) {
      const t = setTimeout(() => setVisible(v => v + 1), STAGGER_MS);
      return () => clearTimeout(t);
    }
    const t = setTimeout(onDone, HOLD_MS);
    return () => clearTimeout(t);
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={styles.introScreen}>
      {/* ── VS header ── */}
      <div className={styles.introHeader}>
        <span className={styles.introMyName}>{username}</span>
        <span className={styles.introVsGlyph}>⚡VS⚡</span>
        <span className={styles.introOppName}>{opponentName}</span>
      </div>

      {/* ── Two-column roster grid ── */}
      <div className={styles.introTeams}>
        {/* My team */}
        <div className={`${styles.introTeam} ${styles.introTeamLeft}`}>
          <div className={styles.introTeamLabel}>YOUR SQUAD</div>
          {SLOTS_CASUAL.map((slot, i) => {
            const p = myRoster?.[slot.id];
            if (!p) return null;
            return (
              <div key={slot.id}
                className={`${styles.introPlayerRow} ${i < visible ? styles.introPlayerVisible : ''}`}
                style={{ borderLeft: `3px solid ${p._color || p.color || '#334155'}` }}>
                <span className={`pos-chip pos-${slot.posClass.replace('pos-','')}`}>{slot.label}</span>
                <span className={styles.introPlayerName}>{p.name}</span>
                <span className={styles.introPlayerOvr} style={{ color: ovrColor(p.overall) }}>{p.overall}</span>
              </div>
            );
          })}
        </div>

        {/* Opponent's team */}
        <div className={`${styles.introTeam} ${styles.introTeamRight}`}>
          <div className={styles.introTeamLabel}>{oppLabel}'S SQUAD</div>
          {SLOTS_CASUAL.map((slot, i) => {
            const p = oppRoster?.[slot.id];
            if (!p) return null;
            return (
              <div key={slot.id}
                className={`${styles.introPlayerRow} ${styles.introPlayerRowRight} ${i < visible ? styles.introPlayerVisible : ''}`}
                style={{ borderLeft: `3px solid ${p._color || p.color || '#334155'}` }}>
                <span className={`pos-chip pos-${slot.posClass.replace('pos-','')}`}>{slot.label}</span>
                <span className={styles.introPlayerName}>{p.name}</span>
                <span className={styles.introPlayerOvr} style={{ color: ovrColor(p.overall) }}>{p.overall}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Footer ── */}
      <div className={styles.introFooter}>
        {done ? '⚡ Simulating series…' : `🏈 Loading teams… ${visible}/${total}`}
      </div>
    </div>
  );
}
