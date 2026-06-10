import { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth.jsx';
import { getTodayChallenge } from '../utils/dailyChallenge.js';
import { hasTodayCompletion, hasYesterdayCompletion } from '../utils/analytics.js';
import styles from './DailyChallenge.module.css';

export default function DailyChallenge({ onStart, onBack, onSignIn }) {
  const { user } = useAuth();
  const [challenge,  setChallenge]  = useState(null);
  const [completed,  setCompleted]  = useState(false);
  const [hasStreak,  setHasStreak]  = useState(false);
  const [checking,   setChecking]   = useState(true);

  useEffect(() => {
    const c = getTodayChallenge();
    setChallenge(c);
    if (user) {
      Promise.all([
        hasTodayCompletion(user.id, c.dateKey),
        hasYesterdayCompletion(user.id, c.dateKey),
      ]).then(([done, streak]) => {
        setCompleted(done);
        setHasStreak(streak);
        setChecking(false);
      });
    } else {
      setChecking(false);
    }
  }, [user]);

  if (!challenge || checking) {
    return (
      <div className={styles.screen}>
        <div className={styles.loadingText}>Loading challenge…</div>
      </div>
    );
  }

  const dateLabel = new Date(challenge.dateKey + 'T12:00:00').toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric',
  });

  return (
    <div className={styles.screen}>
      <div className={styles.card}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.badge}>⚡ DAILY CHAMPS CHALLENGE</div>
          {challenge.theme && (
            <div className={styles.theme}>{challenge.theme}</div>
          )}
          <div className={styles.date}>{dateLabel}</div>
          {challenge.subtitle && (
            <div className={styles.subtitle}>{challenge.subtitle}</div>
          )}
        </div>

        {/* Goal */}
        <div className={styles.goal}>
          <span className={styles.goalEmoji}>🏆</span>
          <div>
            <div className={styles.goalTitle}>Win the Super Bowl</div>
            <div className={styles.goalSub}>Build a squad that meets all requirements, then simulate to glory.</div>
          </div>
        </div>

        {/* Rules */}
        <div className={styles.rulesSection}>
          <div className={styles.rulesTitle}>TODAY'S REQUIREMENTS</div>
          <div className={styles.rulesList}>
            {challenge.rules.map((rule, i) => (
              <div key={i} className={styles.ruleRow}>
                <span className={styles.ruleNum}>{i + 1}</span>
                <span className={styles.ruleLabel}>{rule.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Streak banner */}
        {hasStreak && !completed && (
          <div className={styles.streakBanner}>
            🔥 You completed yesterday's challenge! Win today for a <strong>{(challenge.reward * 2).toLocaleString()} coin</strong> streak bonus.
          </div>
        )}

        {/* Reward */}
        <div className={styles.reward}>
          <span className={styles.rewardIcon}>🪙</span>
          <span className={styles.rewardText}>
            Win the Super Bowl = <strong>{(hasStreak ? challenge.reward * 2 : challenge.reward).toLocaleString()} coins</strong>
            {hasStreak && <span className={styles.rewardBase}> (500 + 500 streak)</span>}
          </span>
        </div>

        {/* State-dependent CTA */}
        {completed ? (
          <div className={styles.completedBanner}>
            ✅ You completed today&apos;s challenge! Come back tomorrow.
          </div>
        ) : (
          <>
            <button
              className={styles.startBtn}
              onClick={() => onStart(challenge)}
            >
              Start Challenge →
            </button>
            {!user && (
              <p className={styles.signInNote}>
                <button className={styles.signInLink} onClick={onSignIn}>Sign in</button>
                {' '}to earn coins when you win.
              </p>
            )}
          </>
        )}

        <button className={styles.backBtn} onClick={onBack}>← Back</button>
      </div>
    </div>
  );
}
