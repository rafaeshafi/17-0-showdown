import { useState } from 'react';
import styles from './Landing.module.css';
import { useAuth } from '../hooks/useAuth.jsx';
import { getAvatar } from '../data/avatars.js';
import FeedbackModal from './FeedbackModal.jsx';

export default function Landing({ onStart, onSavedTeams, onStats, onLeaderboard, onProfile, onSignIn, onDailyChallenge, onOnlineMatch, onVsBot }) {
  const { user, profile } = useAuth();
  const [feedbackOpen,  setFeedbackOpen]  = useState(false);
  const [promoVisible,  setPromoVisible]  = useState(() => !localStorage.getItem('om_promo_v1'));

  function dismissPromo() {
    localStorage.setItem('om_promo_v1', '1');
    setPromoVisible(false);
  }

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

        <div className={styles.ctaGroup}>
          <button className={styles.cta} onClick={onStart}>
            Start New Run &nbsp;→
          </button>
          <div className={styles.secondaryBtns}>
            <button className={styles.dailyBtn} onClick={onDailyChallenge}>
              ⚡ Daily Champs
            </button>
            <button className={styles.onlineBtn} onClick={onOnlineMatch}>
              🌐 Online Match
            </button>
            <button className={styles.botBtn} onClick={onVsBot}>
              🤖 vs Bot
            </button>
          </div>
        </div>

        <div className={styles.navLinks}>
          <button className={styles.navLink} onClick={onSavedTeams}>🗂️ My Teams</button>
          <button className={styles.navLink} onClick={onStats}>📊 Live Stats</button>
          <button className={styles.navLink} onClick={onLeaderboard}>🏆 Leaderboard</button>
          <button className={styles.navLink} onClick={() => setFeedbackOpen(true)}>💬 Feedback</button>
        </div>

        <div className={styles.stats}>
          <div className={styles.stat}>
            <strong>455</strong>
            <span>Squads</span>
          </div>
          <div className={styles.statDivider} />
          <div className={styles.stat}>
            <strong>70k+</strong>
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

        <div className={styles.moreGames}>
          <div className={styles.moreGamesLabel}>MORE GAMES</div>
          <a
            className={styles.gameCard}
            href="https://world-cup-draft-self.vercel.app/"
            target="_blank"
            rel="noreferrer"
          >
            <span className={styles.gameCardEmoji}>⚽</span>
            <div className={styles.gameCardText}>
              <span className={styles.gameCardTitle}>8-0</span>
              <span className={styles.gameCardSub}>WORLD CUP SHOWDOWN</span>
            </div>
            <span className={styles.gameCardArrow}>→</span>
          </a>
        </div>
      </div>

      {feedbackOpen && <FeedbackModal onClose={() => setFeedbackOpen(false)} />}

      {/* ── Online Match promo toast ── */}
      {promoVisible && (
        <div className={styles.promo}>
          <button className={styles.promoDismiss} onClick={dismissPromo} aria-label="Dismiss">×</button>
          <div className={styles.promoNew}>NEW</div>
          <div className={styles.promoTitle}>🌐 Online Match is live!</div>
          <p className={styles.promoBody}>
            Challenge a real opponent head-to-head. Both pick a team, then watch a live 7-game series play out. Try it and let us know what you think!
          </p>
          <div className={styles.promoBtns}>
            <button className={styles.promoPlayBtn} onClick={() => { dismissPromo(); onOnlineMatch?.(); }}>
              Play Online →
            </button>
            <button className={styles.promoFeedbackBtn} onClick={() => { dismissPromo(); setFeedbackOpen(true); }}>
              💬 Give Feedback
            </button>
          </div>
        </div>
      )}

      <footer className={styles.footer} />
    </div>
  );
}
