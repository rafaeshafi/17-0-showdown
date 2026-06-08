import { useState } from 'react';
import styles from './Setup.module.css';

const MODES = [
  {
    id: 'casual',
    label: 'Casual',
    slots: 12,
    lineup: 'QB · RB · 2 WR · TE · EDGE · DL · LB · 2 CB · S · K',
    detail: 'Quick 12-player draft — fast and fun',
  },
  {
    id: 'pro',
    label: 'Pro',
    slots: 25,
    lineup: '3 WR · TE · 5 OL · 2 RB · 2 EDGE · 2 DL · 3 LB · 2 CB · FS · SS · K',
    detail: 'Full NFL depth chart — the complete experience',
  },
];

const ERA_OPTIONS = [
  { id: 'modern',    label: '2010 – Present', eras: ['2010s', '2020s'] },  // individual year squads (main)
  { id: '2020s-era', label: '2020s',           eras: ['2020s-era'] },
  { id: '2010s-era', label: '2010s',           eras: ['2010s-era'] },
  { id: '2000s',     label: '2000s',           eras: ['2000s'] },
  { id: '1990s',     label: '1990s',           eras: ['1990s'] },
  { id: '1980s',     label: '1980s',           eras: ['1980s'] },
  { id: '1970s',     label: '1970s',           eras: ['1970s'] },
  { id: 'all',       label: 'All Eras',        eras: ['all'] },
];

export default function Setup({ onBack, onStart }) {
  const [mode, setMode] = useState('casual');
  const [showRatings, setShowRatings] = useState(true);
  const [eraId, setEraId] = useState('modern');

  const selectedEra = ERA_OPTIONS.find(e => e.id === eraId);

  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <header className={styles.header}>
          <h1 className={styles.title}>17<span>—</span>0</h1>
          <p className={styles.sub}>Draft your greatest NFL roster</p>
        </header>

        <section className={styles.section}>
          <label className={styles.sectionLabel}>ROSTER MODE</label>
          <div className={styles.modeBtns}>
            {MODES.map(m => (
              <button
                key={m.id}
                className={`${styles.modeBtn} ${mode === m.id ? styles.modeBtnActive : ''}`}
                onClick={() => setMode(m.id)}
              >
                <div className={styles.modeTop}>
                  <span className={styles.modeLabel}>{m.label}</span>
                  <span className={styles.modeSlots}>{m.slots} positions</span>
                </div>
                <span className={styles.modeLineup}>{m.lineup}</span>
                <span className={styles.modeDetail}>{m.detail}</span>
              </button>
            ))}
          </div>
        </section>

        <section className={styles.section}>
          <label className={styles.sectionLabel}>ERA</label>
          <div className={styles.eraRow}>
            {ERA_OPTIONS.map(e => (
              <button
                key={e.id}
                className={`${styles.eraChip} ${eraId === e.id ? styles.eraChipActive : ''}`}
                onClick={() => setEraId(e.id)}
              >
                {e.label}
              </button>
            ))}
          </div>
        </section>

        <section className={styles.section}>
          <label className={styles.sectionLabel}>PLAYER RATINGS</label>
          <div className={styles.rowBtns}>
            <button
              className={`${styles.rowBtn} ${showRatings ? styles.rowBtnActive : ''}`}
              onClick={() => setShowRatings(true)}
            >
              <span className={styles.rowBtnLabel}>On</span>
              <span className={styles.rowBtnSub}>Overall ratings visible</span>
            </button>
            <button
              className={`${styles.rowBtn} ${!showRatings ? styles.rowBtnActive : ''}`}
              onClick={() => setShowRatings(false)}
            >
              <span className={styles.rowBtnLabel}>Blind Mode</span>
              <span className={styles.rowBtnSub}>Trust your gut — no ratings</span>
            </button>
          </div>
        </section>

        <button className={styles.startBtn} onClick={() => onStart({ mode, showRatings, eras: selectedEra.eras })}>
          Start Draft →
        </button>

        <footer className={styles.footer}>
          <button className={styles.backBtn} onClick={onBack}>← Back</button>
        </footer>
      </div>
    </div>
  );
}
