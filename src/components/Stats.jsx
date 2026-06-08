import { useEffect, useState } from 'react';
import { getTotalPlays, getPlaysHistory, getTodayPlays } from '../utils/analytics.js';
import styles from './Stats.module.css';

const CONFIGURED = !!(
  import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY
);

function MiniBar({ data }) {
  if (!data.length) return null;
  const max = Math.max(...data.map(d => d.count), 1);
  const recent = data.slice(-14); // show last 14 days

  return (
    <div className={styles.chart}>
      {recent.map((d, i) => {
        const pct = Math.max(4, (d.count / max) * 100);
        const label = new Date(d.date + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
        return (
          <div key={d.date} className={styles.barCol} title={`${label}: ${d.count} plays`}>
            <span className={styles.barCount}>{d.count > 0 ? d.count : ''}</span>
            <div className={styles.bar} style={{ height: `${pct}%` }} />
            {(i === 0 || i === recent.length - 1) && (
              <span className={styles.barLabel}>{label}</span>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function Stats({ onBack, liveCount = null }) {
  const [totalPlays, setTotalPlays] = useState(null);
  const [history,    setHistory]    = useState([]);
  const [todayCount, setTodayCount] = useState(null);
  const [loading,    setLoading]    = useState(true);

  useEffect(() => {
    if (!CONFIGURED) { setLoading(false); return; }

    let cancelled = false;

    async function load() {
      const [total, hist, today] = await Promise.all([
        getTotalPlays(),
        getPlaysHistory(30),
        getTodayPlays(),
      ]);
      if (!cancelled) {
        // Patch today's bar with the accurate aggregate count (avoids server max_rows cap)
        if (hist.length > 0 && today !== null) {
          hist[hist.length - 1] = { ...hist[hist.length - 1], count: today };
        }
        setTotalPlays(total);
        setHistory(hist);
        setTodayCount(today ?? 0);
        setLoading(false);
      }
    }
    load();

    return () => { cancelled = true; };
  }, []);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <button className={styles.back} onClick={onBack}>← Back</button>
        <h1 className={styles.heading}>Live Stats</h1>
      </header>

      {!CONFIGURED ? (
        <div className={styles.setupNotice}>
          <span className={styles.setupIcon}>⚙️</span>
          <h2 className={styles.setupTitle}>Supabase not configured</h2>
          <p className={styles.setupBody}>
            Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to your{' '}
            <code>.env.local</code> file to enable live stats.
          </p>
          <div className={styles.setupSteps}>
            <p>1. Create a free project at <a href="https://supabase.com" target="_blank" rel="noreferrer">supabase.com</a></p>
            <p>2. Run this SQL in the Supabase SQL editor:</p>
            <pre className={styles.sql}>{`create table plays (
  id bigserial primary key,
  created_at timestamptz default now()
);

alter table plays enable row level security;

create policy "Anyone can insert"
  on plays for insert
  with check (true);

create policy "Anyone can read"
  on plays for select
  using (true);`}</pre>
            <p>3. Add to <code>.env.local</code>:</p>
            <pre className={styles.sql}>{`VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key`}</pre>
            <p>4. Redeploy to Vercel with those env vars set.</p>
          </div>
        </div>
      ) : (
        <div className={styles.content}>
          {loading ? (
            <div className={styles.loading}>Loading stats…</div>
          ) : (
            <>
              <div className={styles.bigStats}>
                <div className={styles.bigStat}>
                  <div className={styles.bigStatLabel}>🟢 Live Now</div>
                  <div className={styles.bigStatValue}>
                    {liveCount === null ? '—' : liveCount}
                  </div>
                  <div className={styles.bigStatSub}>people playing right now</div>
                </div>
                <div className={styles.bigStat}>
                  <div className={styles.bigStatLabel}>🏈 All-Time Runs</div>
                  <div className={styles.bigStatValue}>
                    {totalPlays === null ? '—' : totalPlays.toLocaleString()}
                  </div>
                  <div className={styles.bigStatSub}>total drafts started</div>
                </div>
                <div className={styles.bigStat}>
                  <div className={styles.bigStatLabel}>📅 Today</div>
                  <div className={styles.bigStatValue}>{todayCount === null ? '—' : todayCount.toLocaleString()}</div>
                  <div className={styles.bigStatSub}>runs today</div>
                </div>
              </div>

              {history.length > 0 && (
                <div className={styles.chartSection}>
                  <h2 className={styles.chartTitle}>Daily Plays — Last 14 Days</h2>
                  <MiniBar data={history} />
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
