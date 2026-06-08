import { useState } from 'react';
import { submitLeaderboard, getMyRank } from '../utils/analytics.js';
import { validateUsername } from '../utils/nameFilter.js';

/**
 * Self-contained leaderboard submission widget.
 * Props: wins, losses, ties, ovr, mode, eraMode, showRatings, madePlayoffs, wonSuperBowl
 */
export default function LbEntry({ wins, losses, ties, ovr, mode, eraMode, showRatings, madePlayoffs, wonSuperBowl }) {
  const [lbName, setLbName] = useState('');
  const [lbError, setLbError] = useState('');
  const [lbBusy, setLbBusy]   = useState(false);
  const [lbRank, setLbRank]   = useState(null); // number | 'unchanged' | null

  async function handleSubmit() {
    const { ok, error } = validateUsername(lbName);
    if (!ok) { setLbError(error); return; }
    setLbError(''); setLbBusy(true);
    try {
      const trimmed = lbName.trim();
      const res = await submitLeaderboard({
        username: trimmed, wins, losses, ties, ovr, mode,
        eraMode: eraMode || 'modern',
        blind: showRatings === false,
        madePlayoffs, wonSuperBowl,
      });
      if (!res.ok) { setLbError('Could not save — try again'); return; }
      if (res.unchanged) { setLbRank('unchanged'); return; }
      localStorage.setItem('17-0:last-username', trimmed);
      const rank = await getMyRank(trimmed, 'all', mode);
      setLbRank(rank ?? '?');
    } finally { setLbBusy(false); }
  }

  const wrap = {
    background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 12, padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 8,
  };

  if (lbRank && lbRank !== 'unchanged') {
    return (
      <div style={wrap}>
        <p style={{ margin:0, fontSize:16, fontWeight:700, textAlign:'center' }}>
          🏆 Ranked <strong style={{ color:'#f59e0b' }}>#{lbRank}</strong> all‑time!
        </p>
      </div>
    );
  }

  if (lbRank === 'unchanged') {
    return (
      <div style={wrap}>
        <p style={{ margin:0, fontSize:14, color:'#86efac', textAlign:'center' }}>
          ✅ Your existing score for <strong>{lbName.trim()}</strong> is already better!
        </p>
      </div>
    );
  }

  return (
    <div style={wrap}>
      <p style={{ margin:0, fontSize:13, fontWeight:700 }}>
        Post to Leaderboard{' '}
        <span style={{ fontWeight:400, color:'#94a3b8' }}>(optional)</span>
      </p>
      <div style={{ display:'flex', gap:8 }}>
        <input
          style={{ flex:1, background:'rgba(255,255,255,0.06)', border:'1px solid rgba(255,255,255,0.12)', borderRadius:8, color:'#fff', fontSize:14, padding:'8px 12px', outline:'none', minWidth:0 }}
          placeholder="Enter username"
          value={lbName}
          maxLength={20}
          onChange={e => { setLbName(e.target.value); setLbError(''); }}
          onKeyDown={e => e.key === 'Enter' && handleSubmit()}
        />
        <button
          style={{ background: lbBusy || !lbName.trim() ? 'rgba(227,24,55,0.4)' : '#e31837', color:'#fff', border:'none', borderRadius:8, padding:'8px 18px', fontSize:14, fontWeight:700, cursor: lbBusy || !lbName.trim() ? 'default' : 'pointer', whiteSpace:'nowrap' }}
          onClick={handleSubmit}
          disabled={lbBusy || !lbName.trim()}
        >
          {lbBusy ? '…' : 'Submit'}
        </button>
      </div>
      {lbError && <p style={{ margin:0, fontSize:12, color:'#ef4444' }}>{lbError}</p>}
      <p style={{ margin:0, fontSize:11, color:'#94a3b8' }}>Letters, numbers & _ · 3–20 chars · no account needed</p>
    </div>
  );
}
