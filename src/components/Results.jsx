import { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { calculateTeamOverall, getSeasonNarrative, generatePlayerStats } from '../utils/simulate.js';
import { teamLogoUrl } from '../utils/logos.js';
import { saveTeam } from '../utils/savedTeams.js';
import { useAuth } from '../hooks/useAuth.jsx';
import { saveTeamCloud } from '../utils/savedTeamsCloud.js';
import { ShareCard } from './ShareCard.jsx';
import LbEntry from './LbEntry.jsx';
import styles from './Results.module.css';

// Maps config.eras → simulate.js eraMode string for leaderboard storage
function eraSimMode(eras) {
  if (eras && eras.includes('all')) return 'all-eras';
  if (!eras || eras.length === 0) return 'modern';
  const e = eras[0];
  return ['1970s','1980s','1990s','2000s','2010s-era','2020s-era'].includes(e) ? e : 'modern';
}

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
      <span className={styles.tileOvr}>{player._ovr ?? player.overall}</span>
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

// ── Collapsible section ───────────────────────────────────────────────────────
function Collapsible({ title, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className={styles.section}>
      <button className={styles.collapsibleHeader} onClick={() => setOpen(o => !o)}>
        <h2 className={styles.collapsibleTitle}>{title}</h2>
        <span className={`${styles.chevron} ${open ? styles.chevronOpen : ''}`}>▼</span>
      </button>
      {open && <div className={styles.collapsibleBody}>{children}</div>}
    </section>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function Results({ results, roster, slots, config, onRestart, onGoToPlayoffs, onAuth, isChallenge = false, challengeDate }) {
  if (!results) return null;
  const { games, wins, losses, ties, pf, pa,
          totalPassYds, totalRushYds, chemistry, chemNotes, units } = results;

  const cardRef      = useRef(null);
  const [saving, setSaving]           = useState(false);
  const [teamSaved, setTeamSaved]     = useState(false);
  const [naming, setNaming]           = useState(false);
  const [teamName, setTeamName]       = useState('');
  const [expandedGame, setExpandedGame] = useState(null);

  const { user } = useAuth();
  const overall = calculateTeamOverall(roster);

  async function handleSaveTeam() {
    if (user) {
      const saved = await saveTeamCloud(user.id, { roster, slots, results, config, name: teamName });
      if (saved) setTeamSaved(true);
    } else {
      saveTeam({ roster, slots, results, config, name: teamName });
      setTeamSaved(true);
    }
  }

  async function handleScreenshot() {
    if (!cardRef.current || saving) return;
    setSaving(true);
    try {
      const dataUrl = await toPng(cardRef.current, { pixelRatio: 2, cacheBust: true });
      const a = document.createElement('a');
      a.download = isChallenge && challengeDate
        ? `17-0_challenge_${challengeDate}.png`
        : `17-0_squad_${wins}-${losses}.png`;
      a.href = dataUrl;
      a.click();
    } catch (e) {
      console.error('Screenshot failed:', e);
    } finally {
      setSaving(false);
    }
  }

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
      <div className={styles.topNav}>
        <button className={styles.homeBtn} onClick={onRestart}>← Home</button>
      </div>
      <div className={styles.inner} style={{ padding: '40px 20px 0' }}>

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
          <Collapsible title="Unit Ratings">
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
          </Collapsible>
        )}

        {/* ── Formation ── */}
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Roster Formation</h2>
          <FormationField roster={roster} slots={slots} mode={config.mode} />
        </section>

        {/* ── Player Stats ── */}
        <Collapsible title="Player Stats">
          <StatsGroup title="Offense" players={offPlayers} seasonTotals={results} />
          <StatsGroup title="Defense" players={defPlayers} seasonTotals={results} />
          <StatsGroup title="Special Teams" players={stPlayers} seasonTotals={results} />
        </Collapsible>

        {/* ── Schedule ── */}
        <Collapsible title="Season Results">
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
                  const gameIdx = gi++;
                  const g = games[gameIdx];
                  if (!g) continue;
                  const logoUrl = teamLogoUrl(g.opponent);
                  const isExpanded = expandedGame === gameIdx;
                  rows.push(
                    <div key={wk}>
                      <div
                        className={`${styles.gameRow} ${styles['result' + g.result]} ${styles.gameRowClickable}`}
                        onClick={() => setExpandedGame(isExpanded ? null : gameIdx)}
                      >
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
                        <span className={styles.gameExpand}>{isExpanded ? '▲' : '▼'}</span>
                      </div>
                      {isExpanded && (
                        <div className={styles.gameStatsPanel}>
                          <div className={styles.gameStatSide}>
                            <span className={styles.gameStatHead}>YOUR TEAM</span>
                            <div className={styles.gameStatLine}><span>Pass Yds</span><strong>{g.passYds}</strong></div>
                            <div className={styles.gameStatLine}><span>Rush Yds</span><strong>{g.rushYds}</strong></div>
                            <div className={styles.gameStatLine}><span>TDs</span><strong>{g.tds}</strong></div>
                          </div>
                          <div className={styles.gameStatDivider} />
                          <div className={styles.gameStatSide}>
                            <span className={styles.gameStatHead}>{g.opponent}</span>
                            <div className={styles.gameStatLine}><span>Pass Yds</span><strong>{g.oppPassYds}</strong></div>
                            <div className={styles.gameStatLine}><span>Rush Yds</span><strong>{g.oppRushYds}</strong></div>
                            <div className={styles.gameStatLine}><span>TDs</span><strong>{g.oppTds}</strong></div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }
              }
              return rows;
            })()}
          </div>
        </Collapsible>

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
            <ShareCard cardRef={cardRef} roster={roster} slots={slots} results={results} eraMode={eraSimMode(config?.eras)} challengeDate={challengeDate} />
          </div>
          <button
            className={`${styles.screenshotBtn} ${saving ? styles.screenshotBtnSaving : ''}`}
            onClick={handleScreenshot}
            disabled={saving}
          >
            {saving ? '⏳ Saving…' : '📷 Download Squad Card'}
          </button>
        </section>}

        {/* ── Leaderboard entry (not shown in challenge mode) ── */}
        {!isChallenge && (
          <LbEntry
            wins={wins} losses={losses} ties={ties} ovr={overall}
            mode={config?.mode ?? 'casual'}
            eraMode={eraSimMode(config?.eras)}
            showRatings={config?.showRatings ?? true}
            madePlayoffs={!!results.playoffs?.madePlayoffs}
            wonSuperBowl={!!results.playoffs?.wonSuperBowl}
            onAuth={onAuth}
          />
        )}

        {/* ── Actions ── */}
        <div className={styles.actions}>
          {!isChallenge && (
            teamSaved ? (
              <button className={`${styles.saveTeamBtn} ${styles.saveTeamBtnSaved}`} disabled>
                ✅ {teamName.trim() ? `Saved as “${teamName.trim()}”` : 'Team Saved'}
              </button>
            ) : naming ? (
              <div className={styles.saveRow}>
                <input
                  className={styles.teamNameInput}
                  placeholder="Name your squad (optional)"
                  value={teamName}
                  maxLength={40}
                  autoFocus
                  onChange={e => setTeamName(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter')  handleSaveTeam();
                    if (e.key === 'Escape') setNaming(false);
                  }}
                />
                <button className={styles.saveConfirmBtn} onClick={handleSaveTeam}>Save</button>
              </div>
            ) : (
              <button className={styles.saveTeamBtn} onClick={() => setNaming(true)}>
                💾 Save Team
              </button>
            )
          )}
          <button className={styles.restartBtn} onClick={onRestart}>🔄 Try Again</button>
          <p className={styles.shareHint}>Can you go 17&#8209;0?</p>
        </div>

      </div>
    </div>
  );
}
