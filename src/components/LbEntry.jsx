import { useState } from 'react';
import { submitLeaderboardAuthed, getMyRank } from '../utils/analytics.js';
import { useAuth } from '../hooks/useAuth.jsx';

/**
 * Leaderboard submission widget.
 *
 * If the user is signed in: submit button auto-fills their username from profile.
 * If the user is a guest: show "Create account to submit" CTA.
 *
 * Props: wins, losses, ties, ovr, mode, eraMode, showRatings, madePlayoffs, wonSuperBowl, onAuth
 */
export default function LbEntry({ wins, losses, ties, ovr, mode, eraMode, showRatings, madePlayoffs, wonSuperBowl, onAuth }) {
  const { user, profile, loading } = useAuth();

  const [lbBusy,      setLbBusy]      = useState(false);
  const [lbError,     setLbError]     = useState('');
  const [lbRank,      setLbRank]      = useState(null);   // number | 'unchanged' | null

  const wrap = {
    background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 12, padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 8,
  };

  async function handleAuthedSubmit() {
    if (!user || !profile) return;
    setLbError(''); setLbBusy(true);
    try {
      const res = await submitLeaderboardAuthed({
        userId: user.id, username: profile.username,
        wins, losses, ties, ovr, mode,
        eraMode: eraMode || 'modern',
        blind: showRatings === false,
        madePlayoffs, wonSuperBowl,
      });
      if (!res.ok) { setLbError('Could not save — try again'); return; }
      if (res.unchanged) { setLbRank('unchanged'); return; }
      const rank = await getMyRank(profile.username, 'all', mode);
      setLbRank(rank ?? '?');
    } finally { setLbBusy(false); }
  }

  if (loading) return null;

  if (lbRank && lbRank !== 'unchanged') {
    return (
      <div style={wrap}>
        <p style={{ margin: 0, fontSize: 16, fontWeight: 700, textAlign: 'center' }}>
          🏆 Ranked <strong style={{ color: '#f59e0b' }}>#{lbRank}</strong> all‑time!
        </p>
      </div>
    );
  }

  if (lbRank === 'unchanged') {
    return (
      <div style={wrap}>
        <p style={{ margin: 0, fontSize: 14, color: '#86efac', textAlign: 'center' }}>
          ✅ Your existing score is already better — nothing updated.
        </p>
      </div>
    );
  }

  // Guest view
  if (!user) {
    return (
      <div style={wrap}>
        <p style={{ margin: 0, fontSize: 13, fontWeight: 700 }}>
          Post to Leaderboard{' '}
          <span style={{ fontWeight: 400, color: '#94a3b8' }}>(optional)</span>
        </p>
        <button
          style={{ background: '#e31837', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 18px', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}
          onClick={() => onAuth?.('submit your score to the leaderboard')}
        >
          Create Account to Submit
        </button>
        <p style={{ margin: 0, fontSize: 11, color: '#94a3b8' }}>
          Free · takes 30 seconds · no spam
        </p>
      </div>
    );
  }

  // Signed-in view
  return (
    <div style={wrap}>
      <p style={{ margin: 0, fontSize: 13, fontWeight: 700 }}>
        Post to Leaderboard{' '}
        <span style={{ fontWeight: 400, color: '#94a3b8' }}>(optional)</span>
      </p>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ fontSize: 13, color: '#86efac' }}>
          Submitting as <strong>{profile?.username}</strong>
        </span>
        <button
          style={{ background: lbBusy ? 'rgba(227,24,55,0.4)' : '#e31837', color: '#fff', border: 'none', borderRadius: 8, padding: '8px 18px', fontSize: 14, fontWeight: 700, cursor: lbBusy ? 'default' : 'pointer', marginLeft: 'auto', whiteSpace: 'nowrap' }}
          onClick={handleAuthedSubmit}
          disabled={lbBusy}
        >
          {lbBusy ? '…' : 'Submit'}
        </button>
      </div>
      {lbError && <p style={{ margin: 0, fontSize: 12, color: '#ef4444' }}>{lbError}</p>}
    </div>
  );
}
