import { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { calculateTeamOverall, getSeasonNarrative, generatePlayerStats } from '../utils/simulate.js';
import { teamLogoUrl } from '../utils/logos.js';
import { saveTeam } from '../utils/savedTeams.js';
import styles from './Results.module.css';

// ── Formation layout ──────────────────────────────────────────────────────────
const FORMATION = {
  casual: [
    ['k'],                        // K on offensive side (special teams, deepest)
    ['rb1'],
    ['qb'],
    ['wr1', 'te', 'wr2'],
    null,                         // LINE OF SCRIMMAGE
    ['edge1', 'dl1'],
    ['lb1'],
    ['cb1', 's', 'cb2'],
  ],
  pro: [
    ['k'],                        // K on offensive side (special teams, deepest)
    ['rb1', 'rb2'],
    ['qb'],
    ['wr1', 'wr3', 'ol1', 'ol2', 'ol3', 'ol4', 'ol5', 'te', 'wr2'],
    null,                         // LINE OF SCRIMMAGE
    ['edge1', 'dl1', 'dl2', 'edge2'],
    ['lb1', 'lb2', 'lb3'],
    ['cb1', 'fs', 'ss', 'cb2'],
  ],
};

const POS_BG = {
  QB: '#1d4ed8', RB: '#15803d', WR: '#7e22ce', TE: '#9333ea',
  OL: '#c2410c', DL: '#991b1b', LB: '#92400e', CB: '#3730a3',
  S: '#9d174d', K: '#374151', EDGE: '#7c2d12',
};

function PlayerTile({ player, slot }) {
  if (!player) {
    return (
      <div className={styles.tile} style={{ background: 'rgba(255,255,255,0.04)', border: '1.5px dashed rgba(255,255,255,0.15)' }}>
        <span className={styles.tilePos}>{slot.label}</span>
        <span className={styles.tileEmpty}>—</span>
      </div>
    );
  }
  const pos  = player.positions[0];
  const bg   = POS_BG[pos] || '#374151';
  const last = player.name.split(' ').slice(1).join(' ') || player.name;
  // Scale font size down so the name always fits on one line in the 62px tile
  const nameFz = last.length > 11 ? '6.5px' : last.length > 9 ? '7.5px' : last.length > 7 ? '9px' : '10px';

  return (
    <div
      className={styles.tile}
      style={{
        background: bg,
        boxShadow: player._color ? `0 0 12px ${player._color}55` : undefined,
      }}
    >
      <span className={styles.tilePos}>{slot.label}</span>
      <span className={styles.tileName} style={{ fontSize: nameFz }}>{last}</span>
      <span className={styles.tileOvr}>{player.overall}</span>
      {player._year && (
        <span className={styles.tileYear} style={{ color: player._accent || '#ccc' }}>
          '{String(player._year).slice(-2)}
        </span>
      )}
    </div>
  );
}

function FormationField({ roster, slots, mode }) {
  const slotMap = Object.fromEntries(slots.map(s => [s.id, s]));
  const rows = FORMATION[mode] || FORMATION.casual;
  return (
    <div className={styles.field}>
      <div className={styles.fieldEndzone}>OFFENSE</div>
      {rows.map((row, ri) => {
        if (row === null) {
          return (
            <div key={`los-${ri}`} className={styles.fieldLos}>
              <span className={styles.fieldLosLabel}>LINE OF SCRIMMAGE</span>
            </div>
          );
        }
        return (
          <div key={ri} className={styles.fieldRow}>
            {row.map(sid => {
              const slot = slotMap[sid];
              if (!slot) return null;
              return <PlayerTile key={sid} player={roster[sid]} slot={slot} />;
            })}
          </div>
        );
      })}
      <div className={styles.fieldEndzone}>DEFENSE</div>
    </div>
  );
}

// ── Unit ratings panel ────────────────────────────────────────────────────────
function ratingColor(r) {
  if (r >= 92) return '#f59e0b';
  if (r >= 88) return '#22c55e';
  if (r >= 83) return '#3b82f6';
  if (r >= 78) return '#a78bfa';
  return '#6b7280';
}

function UnitBar({ label, value }) {
  const pct = Math.max(0, Math.min(100, ((value - 70) / 30) * 100));
  return (
    <div className={styles.unitBar}>
      <span className={styles.unitBarLabel}>{label}</span>
      <div className={styles.unitBarTrack}>
        <div className={styles.unitBarFill} style={{ width: `${pct}%`, background: ratingColor(value) }} />
      </div>
      <span className={styles.unitBarVal} style={{ color: ratingColor(value) }}>{Math.round(value)}</span>
    </div>
  );
}

// ── Player stats section ──────────────────────────────────────────────────────
const OFF_POS = new Set(['QB', 'RB', 'WR', 'TE', 'OL']);
const DEF_POS = new Set(['DL', 'EDGE', 'LB', 'CB', 'S']);

function StatsGroup({ title, players, seasonTotals }) {
  if (players.length === 0) return null;
  return (
    <div className={styles.statsGroup}>
      <h3 className={styles.statsGroupTitle}>{title}</h3>
      {players.map(({ slot, player }) => {
        const stats = generatePlayerStats(player, slot.id, seasonTotals);
        const entries = Object.entries(stats);
        return (
          <div key={slot.id} className={styles.statsRow}>
            <span className={`pos-chip ${slot.posClass}`}>{slot.label}</span>
            <div className={styles.statsInfo}>
              <span
                className={styles.statsName}
                style={{ textShadow: player._color ? `0 0 6px ${player._color}88` : undefined }}
              >
                {player.name}
              </span>
              {player._year && (
                <span className={styles.statsYear} style={{ color: player._color || '#aaa' }}>
                  {player._year}
                </span>
              )}
            </div>
            <div className={styles.statsNums}>
              {entries.map(([k, v]) => (
                <div key={k} className={styles.statCell}>
                  <span className={styles.statCellLbl}>{k}</span>
                  <span className={styles.statCellVal}>{v}</span>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Share card (captured as PNG) ──────────────────────────────────────────────
const POS_LABEL = { DL: 'EDGE/DT', QB:'QB', RB:'RB', WR:'WR', TE:'TE', OL:'OL', LB:'LB', CB:'CB', S:'S', K:'K' };

export function ShareCard({ cardRef, roster, slots, results }) {
  const { wins, losses, ties, pf, pa } = results;
  const overall   = calculateTeamOverall(roster);
  const narrative = getSeasonNarrative(wins, losses, ties);
  const record    = `${wins}–${losses}${ties > 0 ? `–${ties}` : ''}`;
  const won       = wins > losses;

  const topPlayers = slots
    .map(s => ({ slot: s, player: roster[s.id] }))
    .filter(({ player }) => Boolean(player))
    .sort((a, b) => (b.player.overall || 0) - (a.player.overall || 0))
    .slice(0, 10);

  const c = {
    bg:      '#0d1117',
    card:    '#161b26',
    border:  '#21262d',
    red:     '#e31837',
    green:   '#22c55e',
    gold:    '#d4af37',
    text:    '#f0f6fc',
    text2:   '#8b949e',
    text3:   '#484f58',
  };

  const accentColor = wins === 17 ? c.gold : wins >= 13 ? c.green : wins >= 9 ? c.red : c.text2;

  const rowStyle = { display:'flex', alignItems:'center', gap:10, padding:'6px 12px', borderRadius:6, background: c.card, marginBottom:4 };
  const posChipStyle = (pos) => ({
    fontSize:9, fontWeight:800, letterSpacing:'0.06em',
    padding:'2px 6px', borderRadius:4, background: POS_BG[pos] || '#374151', color:'#fff', flexShrink:0, minWidth:28, textAlign:'center',
  });

  return (
    <div ref={cardRef} style={{
      width: 560,
      background: c.bg,
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      color: c.text,
      padding: '28px 28px 20px',
      borderRadius: 0,
    }}>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:20 }}>
        <div>
          <div style={{ fontSize:36, fontWeight:900, letterSpacing:'-0.04em', lineHeight:1, color: c.text }}>
            <span>17</span>
            <span style={{ color: c.red, margin:'0 2px' }}>—</span>
            <span>0</span>
          </div>
          <div style={{ fontSize:10, fontWeight:700, letterSpacing:'0.10em', color: c.text3, marginTop:3 }}>
            NFL DRAFT SIMULATOR · 2010–PRESENT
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
          <div key={s.label} style={{ flex:1, textAlign:'center', borderRight: i < 3 ? `1px solid ${c.border}` : 'none', padding:'6px 0' }}>
            <div style={{ fontSize:22, fontWeight:900, color: s.label==='DIFF' ? (pf>pa?c.green:c.red) : c.text }}>{s.val}</div>
            <div style={{ fontSize:9, fontWeight:700, letterSpacing:'0.08em', color: c.text3 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Divider */}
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
        <span style={{ fontSize:11, fontWeight:800, letterSpacing:'0.02em', color: c.red }}>17-0-ten.vercel.app</span>
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function Results({ results, roster, slots, config, onRestart, onGoToPlayoffs }) {
  if (!results) return null;
  const { games, wins, losses, ties, pf, pa,
          totalPassYds, totalRushYds, chemistry, chemNotes, units } = results;

  const cardRef      = useRef(null);
  const [saving, setSaving]     = useState(false);
  const [teamSaved, setTeamSaved] = useState(false);

  function handleSaveTeam() {
    saveTeam({ roster, slots, results, config });
    setTeamSaved(true);
  }

  async function handleScreenshot() {
    if (!cardRef.current || saving) return;
    setSaving(true);
    try {
      const dataUrl = await toPng(cardRef.current, { pixelRatio: 2, cacheBust: true });
      const a = document.createElement('a');
      a.download = `17-0_squad_${wins}-${losses}.png`;
      a.href = dataUrl;
      a.click();
    } catch (e) {
      console.error('Screenshot failed:', e);
    } finally {
      setSaving(false);
    }
  }

  const overall   = calculateTeamOverall(roster);
  const narrative = getSeasonNarrative(wins, losses, ties);
  const perfect   = wins === 17;

  const filledSlots = slots
    .map(s => ({ slot: s, player: roster[s.id] }))
    .filter(({ player }) => Boolean(player));

  const offPlayers = filledSlots.filter(({ player }) => OFF_POS.has(player.positions[0]));
  const defPlayers = filledSlots.filter(({ player }) => DEF_POS.has(player.positions[0]));
  const stPlayers  = filledSlots.filter(({ player }) => player.positions[0] === 'K');

  return (
    <div className={styles.page}>
      <div className={styles.inner}>

        {/* ── Hero ── */}
        <section className={`${styles.hero} ${perfect ? styles.heroPerfect : ''}`}>
          <div className={styles.heroEmoji}>{narrative.emoji}</div>
          <h1 className={styles.heroTitle}>{narrative.title}</h1>
          <p className={styles.heroSub}>{narrative.sub}</p>

          <div className={styles.recordDisplay}>
            <div className={styles.recordBlock}>
              <span className={styles.recordNum} style={{ color: '#22c55e' }}>{wins}</span>
              <span className={styles.recordLabel}>Wins</span>
            </div>
            <div className={styles.recordDash}>—</div>
            <div className={styles.recordBlock}>
              <span className={styles.recordNum} style={{ color: '#ef4444' }}>{losses}</span>
              <span className={styles.recordLabel}>Losses</span>
            </div>
            {ties > 0 && (
              <>
                <div className={styles.recordDash}>—</div>
                <div className={styles.recordBlock}>
                  <span className={styles.recordNum} style={{ color: '#f59e0b' }}>{ties}</span>
                  <span className={styles.recordLabel}>Ties</span>
                </div>
              </>
            )}
          </div>

          <div className={styles.statRow}>
            <div className={styles.statItem}><span className={styles.statNum}>{overall}</span><span className={styles.statLbl}>Team OVR</span></div>
            <div className={styles.statItem}><span className={styles.statNum}>{pf}</span><span className={styles.statLbl}>Points For</span></div>
            <div className={styles.statItem}><span className={styles.statNum}>{pa}</span><span className={styles.statLbl}>Points Against</span></div>
            <div className={styles.statItem}>
              <span className={styles.statNum}>{pf > pa ? `+${pf - pa}` : pf - pa}</span>
              <span className={styles.statLbl}>Differential</span>
            </div>
          </div>
        </section>

        {/* ── Unit ratings ── */}
        {units && (
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Unit Ratings</h2>
            <div className={styles.unitGrid}>
              <div className={styles.unitGroup}>
                <p className={styles.unitGroupLabel}>⚔️ OFFENSE</p>
                <UnitBar label="Pass Offense" value={units.passOff} />
                <UnitBar label="Rush Offense" value={units.rushOff} />
              </div>
              <div className={styles.unitGroup}>
                <p className={styles.unitGroupLabel}>🛡️ DEFENSE</p>
                <UnitBar label="Pass Defense" value={units.passDef} />
                <UnitBar label="Rush Defense" value={units.rushDef} />
              </div>
            </div>
            {/* Season production */}
            <div className={styles.prodRow}>
              <div className={styles.prodCell}>
                <span className={styles.prodVal}>{(totalPassYds || 0).toLocaleString()}</span>
                <span className={styles.prodLbl}>Pass Yds</span>
              </div>
              <div className={styles.prodCell}>
                <span className={styles.prodVal}>{(totalRushYds || 0).toLocaleString()}</span>
                <span className={styles.prodLbl}>Rush Yds</span>
              </div>
              <div className={styles.prodCell}>
                <span className={styles.prodVal} style={{ color: chemistry >= 6 ? '#f59e0b' : chemistry >= 3 ? '#22c55e' : '#6b7280' }}>
                  +{(chemistry || 0).toFixed(1)}
                </span>
                <span className={styles.prodLbl}>Chemistry</span>
              </div>
            </div>
            {chemNotes && chemNotes.length > 0 && (
              <div className={styles.chemNotes}>
                {chemNotes.map(n => (
                  <span key={n} className={styles.chemNote}>{n}</span>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ── Formation ── */}
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Roster Formation</h2>
          <FormationField roster={roster} slots={slots} mode={config.mode} />
        </section>

        {/* ── Player Stats ── */}
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Player Stats</h2>
          <StatsGroup title="Offense" players={offPlayers} seasonTotals={results} />
          <StatsGroup title="Defense" players={defPlayers} seasonTotals={results} />
          <StatsGroup title="Special Teams" players={stPlayers} seasonTotals={results} />
        </section>

        {/* ── Schedule ── */}
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Season Results</h2>
          {/* W/L visual timeline */}
          <div className={styles.wlTimeline}>
            {games.map((g, i) => (
              <div
                key={i}
                className={`${styles.wlTick} ${styles['wlTick' + g.result]}`}
                title={`WK ${[1,2,3,4,5,6,7,8,10,11,12,13,14,15,16,17,18][i]}: ${g.result} ${g.teamScore}–${g.oppScore} ${g.opponent}`}
              />
            ))}
          </div>
          <div className={styles.schedule}>
            {(() => {
              const rows = [];
              let gi = 0;
              for (let wk = 1; wk <= 18; wk++) {
                if (wk === 9) {
                  rows.push(
                    <div key="bye" className={styles.byeRow}>
                      <span className={styles.byeWk}>WK 9</span>
                      <span className={styles.byeTag}>BYE WEEK</span>
                    </div>
                  );
                } else {
                  const g = games[gi++];
                  if (!g) continue;
                  const logoUrl = teamLogoUrl(g.opponent);
                  rows.push(
                    <div key={wk} className={`${styles.gameRow} ${styles['result' + g.result]}`}>
                      <span className={styles.gameWk}>WK {wk}</span>
                      <span className={styles.gameResult}>{g.result}</span>
                      <span className={styles.gameOpp}>
                        {logoUrl && (
                          <img
                            src={logoUrl}
                            className={styles.gameLogo}
                            alt=""
                            onError={e => { e.target.style.display = 'none'; }}
                          />
                        )}
                        {g.home ? '' : '@ '}{g.opponent}
                      </span>
                      <span className={styles.gameScore}>{g.teamScore} – {g.oppScore}</span>
                    </div>
                  );
                }
              }
              return rows;
            })()}
          </div>
        </section>

        {/* ── Playoff CTA ── */}
        {results.playoffs?.madePlayoffs ? (
          <div className={styles.playoffCta}>
            <div className={styles.playoffCtaText}>
              <span className={styles.playoffCtaBadge}>
                {results.playoffs.hasBye ? '🏆 First-Round Bye' : '🏈 Playoff Bound'}
              </span>
              <p className={styles.playoffCtaSub}>
                You qualified for the postseason. Head to the bracket and simulate your run.
              </p>
            </div>
            <button className={styles.playoffCtaBtn} onClick={onGoToPlayoffs}>
              Head to Playoffs →
            </button>
          </div>
        ) : (
          <div className={styles.missedPlayoffsBanner}>
            <span>❌ Did not qualify for the postseason</span>
            <span className={styles.missedPlayoffsSub}>
              {wins >= 7 ? 'Missed by the narrowest of margins.' : 'Better luck next time.'}
            </span>
          </div>
        )}

        {/* ── Share card — hidden when user made playoffs (shown post-elimination in Playoffs view) ── */}
        {!results.playoffs?.madePlayoffs && <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Squad Card</h2>
          <p className={styles.shareCardHint}>Download a card of your squad and result to share.</p>
          <div className={styles.shareCardWrap}>
            <ShareCard cardRef={cardRef} roster={roster} slots={slots} results={results} />
          </div>
          <button
            className={`${styles.screenshotBtn} ${saving ? styles.screenshotBtnSaving : ''}`}
            onClick={handleScreenshot}
            disabled={saving}
          >
            {saving ? '⏳ Saving…' : '📷 Download Squad Card'}
          </button>
        </section>}

        {/* ── Actions ── */}
        <div className={styles.actions}>
          <button
            className={`${styles.saveTeamBtn} ${teamSaved ? styles.saveTeamBtnSaved : ''}`}
            onClick={handleSaveTeam}
            disabled={teamSaved}
          >
            {teamSaved ? '✅ Team Saved' : '💾 Save Team'}
          </button>
          <button className={styles.restartBtn} onClick={onRestart}>🔄 Try Again</button>
          <p className={styles.shareHint}>Can you go 17&#8209;0?</p>
        </div>

      </div>
    </div>
  );
}
