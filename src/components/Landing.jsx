import { useState } from 'react';
import styles from './Landing.module.css';
import { useAuth } from '../hooks/useAuth.jsx';
import { getAvatar } from '../data/avatars.js';
import FeedbackModal from './FeedbackModal.jsx';

export default function Landing({ onStart, onSavedTeams, onStats, onLeaderboard, onProfile, onSignIn, onDailyChallenge }) {
  const { user, profile } = useAuth();
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  return (
    <div className={styles.page}>
      {/* ── Top-right profile chip ── */}
      {user ? (
        <button className={styles.profileChip} onClick={() => onProfile?.(profile?.username)}>
          <span className={styles.profileAvatar}>{getAvatar(profile?.avatar_id).emoji}</span>
          <span className={styles.profileName}>{profile?.username ?? '…'}</span>
        </button>
      ) : (
        <button className={styles.signInChip} onClick={() => onSignIn?.()}>
          Sign In
        </button>
      )}
      <div className={styles.center}>
        <div className={styles.badge}>
          <span className={styles.dot} />
          NFL DRAFT GAME · 1970s — PRESENT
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
          <span className={styles.eraPill}>1970s</span>
          <span className={styles.eraPill}>1980s</span>
          <span className={styles.eraPill}>1990s</span>
          <span className={styles.eraPill}>2000s</span>
          <span className={styles.eraPill}>2010s</span>
          <span className={styles.eraPill}>2020s</span>
        </div>

        <div className={styles.ctaRow}>
          <button className={styles.cta} onClick={onStart}>
            Start New Run &nbsp;→
          </button>
          <button className={styles.dailyBtn} onClick={onDailyChallenge}>
            ⚡ Daily Champs
          </button>
        </div>

        <div className={styles.navLinks}>
          <button className={styles.navLink} onClick={onSavedTeams}>🗂️ My Teams</button>
          <button className={styles.navLink} onClick={onStats}>📊 Live Stats</button>
          <button className={styles.navLink} onClick={onLeaderboard}>🏆 Leaderboard</button>
          <button className={styles.navLink} onClick={() => setFeedbackOpen(true)}>💬 Feedback</button>
        </div>

        {feedbackOpen && <FeedbackModal onClose={() => setFeedbackOpen(false)} />}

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
