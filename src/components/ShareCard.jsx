import { calculateTeamOverall, getSeasonNarrative } from '../utils/simulate.js';

const ERA_LABEL = {
  'modern':    '2010 – PRESENT',
  'all-eras':  'ALL ERAS',
  '2020s-era': '2020s',
  '2010s-era': '2010s',
  '2000s':     '2000s',
  '1990s':     '1990s',
  '1980s':     '1980s',
  '1970s':     '1970s',
};

const POS_BG = {
  QB: '#1d4ed8', RB: '#15803d', WR: '#7e22ce', TE: '#9333ea',
  OL: '#c2410c', DL: '#991b1b', LB: '#92400e', CB: '#3730a3',
  S: '#9d174d', K: '#374151', EDGE: '#7c2d12',
};

function formatChallengeDate(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${months[m - 1]} ${d}, ${y}`;
}

export function ShareCard({ cardRef, roster, slots, results, eraMode, challengeDate }) {
  const { wins, losses, ties, pf, pa } = results;
  const overall   = calculateTeamOverall(roster);
  const narrative = getSeasonNarrative(wins, losses, ties);
  const record    = `${wins}–${losses}${ties > 0 ? `–${ties}` : ''}`;

  const topPlayers = slots
    .map(s => ({ slot: s, player: roster[s.id] }))
    .filter(({ player }) => Boolean(player))
    .sort((a, b) => (b.player.overall || 0) - (a.player.overall || 0))
    .slice(0, 10);

  const c = {
    bg:     '#0d1117', card:   '#161b26', border: '#21262d',
    red:    '#e31837', green:  '#22c55e', gold:   '#d4af37',
    text:   '#f0f6fc', text2:  '#8b949e', text3:  '#484f58',
  };

  const accentColor = wins === 17 ? c.gold : wins >= 13 ? c.green : wins >= 9 ? c.red : c.text2;

  const rowStyle = {
    display: 'flex', alignItems: 'center', gap: 10,
    padding: '6px 12px', borderRadius: 6, background: c.card, marginBottom: 4,
  };
  const posChipStyle = (pos) => ({
    fontSize: 9, fontWeight: 800, letterSpacing: '0.06em',
    padding: '2px 6px', borderRadius: 4,
    background: POS_BG[pos] || '#374151', color: '#fff',
    flexShrink: 0, minWidth: 28, textAlign: 'center',
  });

  return (
    <div ref={cardRef} style={{
      width: 560, background: c.bg,
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      color: c.text, padding: '28px 28px 20px', borderRadius: 0,
    }}>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom: 20 }}>
        <div>
          <div style={{ fontSize:36, fontWeight:900, letterSpacing:'-0.04em', lineHeight:1, color: c.text }}>
            <span>17</span><span style={{ color: c.red, margin:'0 2px' }}>—</span><span>0</span>
          </div>
          <div style={{ fontSize:10, fontWeight:700, letterSpacing:'0.10em', color: c.text3, marginTop:3 }}>
            {challengeDate
              ? `⚡ DAILY CHAMPS CHALLENGE · ${formatChallengeDate(challengeDate)}`
              : `NFL DRAFT SIMULATOR · ${ERA_LABEL[eraMode] ?? '2010 – PRESENT'}`}
          </div>
        </div>
        <div style={{ textAlign:'right' }}>
          <div style={{ fontSize:48, fontWeight:900, letterSpacing:'-0.04em', lineHeight:1, color: accentColor }}>
            {record}
          </div>
          <div style={{ fontSize:11, fontWeight:700, color: c.text2, marginTop:4 }}>
            {narrative.emoji} {narrative.title.replace(/\d+–\d+(–\d+)?\s*—\s*/, '')}
          </div>
        </div>
      </div>

      {/* Divider */}
      <div style={{ height:1, background: c.border, marginBottom:16 }} />

      {/* Stats row */}
      <div style={{ display:'flex', gap:0, marginBottom:16 }}>
        {[
          { label:'OVR', val: overall },
          { label:'PF',  val: pf },
          { label:'PA',  val: pa },
          { label:'DIFF', val: pf > pa ? `+${pf-pa}` : pf-pa },
        ].map((s, i) => (
          <div key={s.label} style={{
            flex:1, textAlign:'center',
            borderRight: i < 3 ? `1px solid ${c.border}` : 'none', padding:'6px 0',
          }}>
            <div style={{ fontSize:22, fontWeight:900, color: s.label==='DIFF' ? (pf>pa?c.green:c.red) : c.text }}>{s.val}</div>
            <div style={{ fontSize:9, fontWeight:700, letterSpacing:'0.08em', color: c.text3 }}>{s.label}</div>
          </div>
        ))}
      </div>

      <div style={{ height:1, background: c.border, marginBottom:14 }} />

      {/* Players */}
      <div style={{ fontSize:9, fontWeight:800, letterSpacing:'0.10em', color: c.text3, marginBottom:8 }}>SQUAD</div>
      <div>
        {topPlayers.map(({ slot, player }) => {
          const pos  = player.positions[0];
          const last = player.name.split(' ').slice(1).join(' ') || player.name;
          const year = player._year ? `'${String(player._year).slice(-2)}` : '';
          return (
            <div key={slot.id} style={rowStyle}>
              <span style={posChipStyle(pos)}>{slot.label}</span>
              <span style={{ flex:1, fontSize:12, fontWeight:700, color: c.text }}>{last}</span>
              {year && <span style={{ fontSize:10, fontWeight:700, color: player._color || c.text3 }}>{year}</span>}
              <span style={{ fontSize:14, fontWeight:900, color: c.text2, minWidth:28, textAlign:'right' }}>{player.overall}</span>
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div style={{ marginTop:18, paddingTop:12, borderTop:`1px solid ${c.border}`, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
        <span style={{ fontSize:10, fontWeight:700, letterSpacing:'0.08em', color: c.text2 }}>17-0 · NFL DRAFT SIMULATOR</span>
        <span style={{ fontSize:11, fontWeight:800, letterSpacing:'0.02em', color: c.red }}>17-0-showdown.com</span>
      </div>
    </div>
  );
}
