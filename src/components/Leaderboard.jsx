import { useState, useEffect } from 'react';
import { getLeaderboard, getTodayChallengeCompletions } from '../utils/analytics.js';
import styles from './Leaderboard.module.css';

const PERIODS = [
  { key: 'all',   label: 'All Time'   },
  { key: 'week',  label: 'This Week'  },
  { key: 'today', label: 'Today'      },
];

const MODE_FILTERS = [
  { key: 'all',    label: 'All Modes' },
  { key: 'casual', label: 'Casual'    },
  { key: 'pro',    label: 'Pro'       },
];

const STATS_FILTERS = [
  { key: 'all',   label: 'All'       },
  { key: 'stats', label: '👁 Stats On' },
  { key: 'blind', label: '🙈 Blind'   },
];

const ERA_FILTERS = [
  { key: 'all',        label: 'All'            },
  { key: 'modern',     label: '2010 – Present' },
  { key: 'all-eras',   label: 'All Eras'       },
  { key: '2020s-era',  label: '2020s'          },
  { key: '2010s-era',  label: '2010s'          },
  { key: '2000s',      label: '2000s'          },
  { key: '1990s',      label: '1990s'          },
  { key: '1980s',      label: '1980s'          },
  { key: '1970s',      label: '1970s'          },
];

function ovrColor(ovr) {
  if (ovr >= 95) return '#d97706';
  if (ovr >= 90) return '#16a34a';
  if (ovr >= 85) return '#2563eb';
  if (ovr >= 80) return '#7c3aed';
  return '#6b7280';
}

function rankLabel(i) {
  if (i === 0) return '🥇';
  if (i === 1) return '🥈';
  if (i === 2) return '🥉';
  return `#${i + 1}`;
}

export default function Leaderboard({ onBack, onProfile }) {
  const [period,      setPeriod]      = useState('all');
  const [modeFilter,  setModeFilter]  = useState('all');
  const [eraFilter,   setEraFilter]   = useState('all');
  const [statsFilter, setStatsFilter] = useState('all');
  const [entries,     setEntries]     = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [champions,    setChampions]    = useState([]);
  const [champsLoaded, setChampsLoaded] = useState(false);
  const [champsOpen,   setChampsOpen]   = useState(false);

  const myUsername = localStorage.getItem('17-0:last-username') || null;

  useEffect(() => {
    setLoading(true);
    setEntries([]);
    getLeaderboard(period, 100, modeFilter, eraFilter, statsFilter).then(data => {
      setEntries(data);
      setLoading(false);
    });
  }, [period, modeFilter, eraFilter, statsFilter]);

  useEffect(() => {
    getTodayChallengeCompletions().then(data => {
      setChampions(data);
      setChampsLoaded(true);
    });
  }, []);

  const myRankIdx = myUsername ? entries.findIndex(e => e.username === myUsername) : -1;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <button className={styles.back} onClick={onBack}>← Back</button>
        <h1 className={styles.heading}>🏆 Leaderboard</h1>
      </header>

      {/* ── Daily Champs — today's winners ── */}
      {champsLoaded && (
        <div className={styles.champsSection}>
          <div
            className={`${styles.champsHeader} ${champions.length > 0 ? styles.champsHeaderClickable : ''}`}
            onClick={() => champions.length > 0 && setChampsOpen(o => !o)}
          >
            <span className={styles.champsBolt}>⚡</span>
            <span className={styles.champsTitle}>Today's Challenge Champions</span>
            {champions.length > 0 ? (
              <>
                <span className={styles.champsFirstUser}>🥇 {champions[0].username}</span>
                <span className={styles.champsCount}>{champions.length}</span>
                <span className={styles.champsChevron}>{champsOpen ? '▲' : '▼'}</span>
              </>
            ) : null}
          </div>
          {champions.length === 0 ? (
            <p className={styles.champsEmpty}>No one has won today yet — be the first!</p>
          ) : champsOpen ? (
            <div className={styles.champsList}>
              {champions.map((c, i) => (
                <button
                  key={`${c.username}-${i}`}
                  className={styles.champsPill}
                  onClick={ev => { ev.stopPropagation(); onProfile?.(c.username); }}
                >
                  {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '🏆'} {c.username}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      )}

      <div className={styles.modeTabs}>
        {MODE_FILTERS.map(m => (
          <button
            key={m.key}
            className={`${styles.modeTab} ${modeFilter === m.key ? styles.modeTabActive : ''}`}
            onClick={() => setModeFilter(m.key)}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className={styles.modeTabs}>
        {ERA_FILTERS.map(e => (
          <button
            key={e.key}
            className={`${styles.modeTab} ${eraFilter === e.key ? styles.modeTabActive : ''}`}
            onClick={() => setEraFilter(e.key)}
          >
            {e.label}
          </button>
        ))}
      </div>

      <div className={styles.modeTabs}>
        {STATS_FILTERS.map(s => (
          <button
            key={s.key}
            className={`${styles.modeTab} ${statsFilter === s.key ? styles.modeTabActive : ''}`}
            onClick={() => setStatsFilter(s.key)}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className={styles.tabs}>
        {PERIODS.map(p => (
          <button
            key={p.key}
            className={`${styles.tab} ${period === p.key ? styles.tabActive : ''}`}
            onClick={() => setPeriod(p.key)}
          >
            {p.label}
          </button>
        ))}
      </div>

      {myRankIdx >= 0 && (
        <div className={styles.myRankBar}>
          You&rsquo;re ranked <strong>#{myRankIdx + 1}</strong> — {PERIODS.find(p => p.key === period)?.label}
        </div>
      )}

      {loading ? (
        <div className={styles.empty}><span className={styles.emptyIcon}>⏳</span><p>Loading…</p></div>
      ) : entries.length === 0 ? (
        <div className={styles.empty}><span className={styles.emptyIcon}>🏈</span><p>No runs yet for this period.</p></div>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th className={styles.thRank}>#</th>
                <th>Username</th>
                <th className={styles.thRec}>Record</th>
                <th className={styles.thOvr}>OVR</th>
                <th className={styles.thMode}>Mode</th>
                <th className={styles.thBadge}></th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e, i) => {
                const isMe = e.username === myUsername;
                const rec  = e.ties > 0
                  ? `${e.wins}–${e.losses}–${e.ties}`
                  : `${e.wins}–${e.losses}`;
                return (
                  <tr key={e.username} className={`${styles.row} ${isMe ? styles.rowMe : ''}`}>
                    <td className={styles.tdRank}>{rankLabel(i)}</td>
                    <td className={styles.tdUser}>
                      {e.user_id ? (
                        <button
                          style={{ background: 'none', border: 'none', color: '#f0f6fc', fontWeight: 700, cursor: 'pointer', padding: 0, fontSize: 'inherit', textDecoration: 'underline', textDecorationColor: 'rgba(255,255,255,0.3)' }}
                          onClick={() => onProfile?.(e.username)}
                        >
                          {e.username}
                        </button>
                      ) : (
                        <span style={{ color: '#8b949e' }}>
                          {e.username} <span title="Guest entry — no account">🎮</span>
                        </span>
                      )}
                    </td>
                    <td className={styles.tdRec}>{rec}</td>
                    <td className={styles.tdOvr} style={{ color: e.blind ? '#4b5563' : ovrColor(e.ovr) }}>
                      {e.blind ? '?' : e.ovr}
                    </td>
                    <td className={styles.tdMode}>
                      {e.mode === 'pro' ? 'Pro' : 'Casual'}
                      {e.blind && <span className={styles.blindChip}>🙈</span>}
                    </td>
                    <td className={styles.tdBadge}>
                      {e.won_super_bowl ? '🏆' : e.made_playoffs ? '🏈' : ''}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
