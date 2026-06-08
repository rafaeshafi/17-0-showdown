import styles from './Landing.module.css';

const YT_ID = 'LGIiTQpdzCU';

export default function Landing({ onStart, onSavedTeams, onStats }) {
  return (
    <div className={styles.page}>

      {/* ── YouTube background ── */}
      <div className={styles.videoBg}>
        <iframe
          className={styles.videoFrame}
          src={`https://www.youtube.com/embed/${YT_ID}?autoplay=1&mute=1&loop=1&playlist=${YT_ID}&controls=0&showinfo=0&rel=0&modestbranding=1&playsinline=1&disablekb=1&iv_load_policy=3&start=35`}
          title="background"
          allow="autoplay; encrypted-media"
          allowFullScreen={false}
          tabIndex={-1}
          aria-hidden="true"
        />
        {/* dark vignette so text stays readable */}
        <div className={styles.videoOverlay} />
      </div>
      <div className={styles.center}>
        <div className={styles.badge}>
          <span className={styles.dot} />
          NFL DRAFT GAME · 2010 — PRESENT
        </div>

        <h1 className={styles.logo}>
          <span className={styles.logoNum}>17</span>
          <span className={styles.logoDash}>—</span>
          <span className={styles.logoZero}>0</span>
        </h1>

        <p className={styles.headline}>
          Draft the greatest NFL roster of all time.<br />
          Simulate a perfect season.
        </p>

        <p className={styles.sub}>
          Spin the wheel. Pick your players. Can you go 17&#8209;0?
        </p>

        <div className={styles.eraRow}>
          <span className={styles.eraPill}>2010 – 2025</span>
        </div>

        <button className={styles.cta} onClick={onStart}>
          Start New Run &nbsp;→
        </button>

        <div className={styles.navLinks}>
          <button className={styles.navLink} onClick={onSavedTeams}>🗂️ My Teams</button>
          <button className={styles.navLink} onClick={onStats}>📊 Live Stats</button>
        </div>

        <div className={styles.stats}>
          <div className={styles.stat}>
            <strong>455</strong>
            <span>Squads</span>
          </div>
          <div className={styles.statDivider} />
          <div className={styles.stat}>
            <strong>10,900+</strong>
            <span>Players</span>
          </div>
          <div className={styles.statDivider} />
          <div className={styles.stat}>
            <strong>6</strong>
            <span>Eras</span>
          </div>
          <div className={styles.statDivider} />
          <div className={styles.stat}>
            <strong>17</strong>
            <span>Games</span>
          </div>
        </div>
      </div>

      <footer className={styles.footer}>
        <p>Inspired by <a href="https://38-0.app" target="_blank" rel="noreferrer">38-0.app</a> &amp; <a href="https://82-0.com" target="_blank" rel="noreferrer">82-0.com</a></p>
      </footer>
    </div>
  );
}
