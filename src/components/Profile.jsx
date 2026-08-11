import { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth.jsx';
import { AVATARS, getAvatar, ownsAvatar } from '../data/avatars.js';
import { getCloudSavedTeams } from '../utils/savedTeamsCloud.js';
import { getProfileRankings } from '../utils/analytics.js';
import { purchaseAvatar, equipAvatar } from '../utils/shop.js';
import { supabase } from '../utils/supabase.js';
import styles from './Profile.module.css';

const RANK_COLORS = { 1: '#d4af37', 2: '#c0c0c0', 3: '#cd7f32' };
function rankColor(n) { return RANK_COLORS[n] ?? (n <= 10 ? '#22c55e' : '#f0f6fc'); }

function formatRecord(wins, losses, ties) {
  return ties > 0 ? `${wins}–${losses}–${ties}` : `${wins}–${losses}`;
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/**
 * Profile page — shows owner controls when viewing own profile, public view otherwise.
 *
 * Props:
 *   username  — whose profile to show. null = show own profile.
 *   onBack    — navigate back
 *   onAuth    — (label) => navigate to auth screen (used if accessing own profile while logged out)
 */
export default function Profile({ username, onBack, onAuth }) {
  const { user, profile: ownProfile, signOut, setProfileRow } = useAuth();

  const [profileData, setProfileData] = useState(null);
  const [savedTeams,  setSavedTeams]  = useState([]);
  const [rankings,    setRankings]    = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [showAll,     setShowAll]     = useState(false);
  const [pendingBuy,  setPendingBuy]  = useState(null);  // avatar awaiting purchase confirm
  const [shopBusy,    setShopBusy]    = useState(false);
  const [shopError,   setShopError]   = useState('');

  // Determine if this is the signed-in user's own profile
  const isOwn = !username || (ownProfile && ownProfile.username === username);
  const targetUsername = username ?? ownProfile?.username;

  useEffect(() => {
    if (!targetUsername) {
      setLoading(false);
      return;
    }
    loadProfile(targetUsername);
  }, [targetUsername]);

  async function loadProfile(uname) {
    setLoading(true);
    try {
      // Fetch profile row
      const { data: prof } = await supabase
        .from('profiles')
        .select('*')
        .eq('username', uname)
        .single();
      setProfileData(prof);

      if (!prof) { setLoading(false); return; }

      // Fetch saved teams and rankings in parallel
      const [teams, ranks] = await Promise.all([
        getCloudSavedTeams(prof.id),
        getProfileRankings(uname),
      ]);
      setSavedTeams(teams);
      setRankings(ranks);
    } finally {
      setLoading(false);
    }
  }

  async function handleSignOut() {
    await signOut();
    onBack?.();
  }

  /** Applies a profile row returned by a shop RPC to both local and auth state. */
  function applyProfile(row) {
    setProfileData(row);
    setProfileRow(row);
  }

  /** Owned/free → equip immediately. Locked → arm the confirm step. */
  async function handleAvatarClick(av) {
    if (shopBusy || av.id === profileData.avatar_id) return;
    setShopError('');

    if (!ownsAvatar(av, profileData)) {
      setPendingBuy(pendingBuy?.id === av.id ? null : av);
      return;
    }

    setPendingBuy(null);
    setShopBusy(true);
    const { profile: row, error } = await equipAvatar(av.id);
    if (error) setShopError(error); else applyProfile(row);
    setShopBusy(false);
  }

  async function handleConfirmBuy() {
    if (!pendingBuy || shopBusy) return;
    setShopBusy(true);
    setShopError('');
    const { profile: row, error } = await purchaseAvatar(pendingBuy.id);
    if (error) setShopError(error);
    else { applyProfile(row); setPendingBuy(null); }
    setShopBusy(false);
  }

  if (loading) {
    return (
      <div className={styles.screen}>
        <div className={styles.header}>
          <button className={styles.backBtn} onClick={onBack}>←</button>
          <span className={styles.pageTitle}>Profile</span>
        </div>
        <p className={styles.loading}>Loading…</p>
      </div>
    );
  }

  // Not logged in and trying to view own profile
  if (!targetUsername) {
    return (
      <div className={styles.screen}>
        <div className={styles.header}>
          <button className={styles.backBtn} onClick={onBack}>←</button>
          <span className={styles.pageTitle}>Profile</span>
        </div>
        <div className={styles.loading}>
          <p>Sign in to view your profile.</p>
          <button
            style={{ background: '#e31837', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 24px', fontWeight: 700, cursor: 'pointer', marginTop: 12 }}
            onClick={() => onAuth?.('view your profile')}
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  if (!profileData) {
    return (
      <div className={styles.screen}>
        <div className={styles.header}>
          <button className={styles.backBtn} onClick={onBack}>←</button>
          <span className={styles.pageTitle}>Profile</span>
        </div>
        <p className={styles.loading}>Profile not found.</p>
      </div>
    );
  }

  const av       = getAvatar(profileData.avatar_id);
  const runs     = savedTeams.length;
  const bestTeam = savedTeams.reduce((best, t) => {
    if (!best) return t;
    return t.wins > best.wins || (t.wins === best.wins && t.ovr > best.ovr) ? t : best;
  }, null);
  const bestRecord = bestTeam ? formatRecord(bestTeam.wins, bestTeam.losses, bestTeam.ties) : '—';
  const sbWins   = savedTeams.filter(t => t.won_super_bowl).length;
  const topOvr   = savedTeams.reduce((max, t) => Math.max(max, t.ovr ?? 0), 0);
  const visibleTeams = showAll ? savedTeams : savedTeams.slice(0, 3);

  return (
    <div className={styles.screen}>
      {/* Nav */}
      <div className={styles.header}>
        <button className={styles.backBtn} onClick={onBack}>←</button>
        <span className={styles.pageTitle}>{isOwn ? 'My Profile' : `${profileData.username}'s Profile`}</span>
      </div>

      {/* Avatar + name */}
      <div className={styles.profileHeader}>
        <div className={styles.avatar}>{av.emoji}</div>
        <div>
          <div className={styles.profileName}>{profileData.username}</div>
          <div className={styles.memberSince}>
            Member since {new Date(profileData.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </div>
        </div>
      </div>

      {/* Career stats strip */}
      <div className={styles.statsStrip}>
        <div className={styles.statCell}>
          <div className={styles.statValue} style={{ color: '#e31837' }}>{runs}</div>
          <div className={styles.statLabel}>Runs</div>
        </div>
        <div className={styles.statCell}>
          <div className={styles.statValue} style={{ color: '#d4af37' }}>{bestRecord}</div>
          <div className={styles.statLabel}>Best</div>
        </div>
        <div className={styles.statCell}>
          <div className={styles.statValue} style={{ color: '#22c55e' }}>{sbWins}</div>
          <div className={styles.statLabel}>SB Wins</div>
        </div>
        <div className={styles.statCell}>
          <div className={styles.statValue} style={{ color: '#22c55e' }}>{topOvr || '—'}</div>
          <div className={styles.statLabel}>Top OVR</div>
        </div>
      </div>

      {/* Daily Champs */}
      <div className={styles.section}>
        <div className={styles.sectionLabel}>⚡ Daily Champs Challenge</div>
        <div className={styles.champsCard}>
          <div className={styles.champsItem}>
            <div className={styles.champsValue} style={{ color: '#fbbf24' }}>
              🪙 {(profileData.coins ?? 0).toLocaleString()}
            </div>
            <div className={styles.champsLabel}>Coin Balance</div>
          </div>
          <div className={styles.champsDivider} />
          <div className={styles.champsItem}>
            <div className={styles.champsValue} style={{ color: '#22c55e' }}>
              {profileData.sbc_completions ?? 0}
            </div>
            <div className={styles.champsLabel}>Challenges Won</div>
          </div>
        </div>
      </div>

      {/* Locker Room — avatar shop (owner only) */}
      {isOwn && user && (
        <div className={styles.section}>
          <div className={styles.sectionLabel}>🏪 Locker Room</div>
          <p className={styles.shopIntro}>
            Spend coins on an avatar — it shows on your profile and everywhere you play.
            Earn more by winning Daily Challenges (500, or 1,000 on a streak) and Online Matches (300).
          </p>

          <div className={styles.avatarGrid}>
            {AVATARS.map(av => {
              const owned    = ownsAvatar(av, profileData);
              const equipped = av.id === profileData.avatar_id;
              const affordable = (profileData.coins ?? 0) >= av.cost;
              const cls = [
                styles.avatarTile,
                equipped                      ? styles.avatarTileEquipped : '',
                !owned && affordable          ? styles.avatarTileAffordable : '',
                !owned && !affordable         ? styles.avatarTileLocked : '',
                pendingBuy?.id === av.id      ? styles.avatarTilePending : '',
              ].filter(Boolean).join(' ');

              return (
                <button
                  key={av.id}
                  className={cls}
                  onClick={() => handleAvatarClick(av)}
                  disabled={shopBusy}
                  title={av.label}
                >
                  <span className={styles.avatarTileEmoji}>{av.emoji}</span>
                  <span className={styles.avatarTileTag}>
                    {equipped ? 'Equipped' : owned ? 'Owned' : `🪙 ${av.cost.toLocaleString()}`}
                  </span>
                </button>
              );
            })}
          </div>

          {pendingBuy && (
            <div className={styles.buyBar}>
              <span className={styles.buyBarText}>
                {pendingBuy.emoji} <strong>{pendingBuy.label}</strong> — 🪙 {pendingBuy.cost.toLocaleString()}
              </span>
              <div className={styles.buyBarActions}>
                <button className={styles.buyCancel} onClick={() => setPendingBuy(null)} disabled={shopBusy}>
                  Cancel
                </button>
                <button
                  className={styles.buyConfirm}
                  onClick={handleConfirmBuy}
                  disabled={shopBusy || (profileData.coins ?? 0) < pendingBuy.cost}
                >
                  {shopBusy
                    ? 'Buying…'
                    : (profileData.coins ?? 0) < pendingBuy.cost
                      ? `Need ${(pendingBuy.cost - (profileData.coins ?? 0)).toLocaleString()} more`
                      : 'Buy & Equip'}
                </button>
              </div>
            </div>
          )}

          {shopError && <p className={styles.shopError}>{shopError}</p>}
        </div>
      )}

      {/* Rankings */}
      {rankings.length > 0 && (
        <div className={styles.section}>
          <div className={styles.sectionLabel}>🏆 Leaderboard Rankings</div>
          {rankings.map((r, i) => (
            <div key={i} className={styles.rankCard}>
              <div>
                <div className={styles.rankLabel}>{r.label}</div>
                <div className={styles.rankSub}>{r.sublabel}</div>
              </div>
              <div className={styles.rankNum} style={{ color: rankColor(r.rank) }}>
                #{r.rank}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Saved teams */}
      <div className={styles.section}>
        <div className={styles.sectionLabel}>💾 Saved Teams</div>
        {savedTeams.length === 0 ? (
          <p className={styles.empty}>No saved teams yet.</p>
        ) : (
          <>
            {visibleTeams.map(t => {
              const record = formatRecord(t.wins, t.losses, t.ties);
              const color = t.wins === 17 ? '#d4af37' : t.wins >= 14 ? '#22c55e' : '#f0f6fc';
              return (
                <div key={t.id} className={styles.teamCard}>
                  <div>
                    <div className={styles.teamRecord} style={{ color }}>
                      {record} {t.won_super_bowl ? '🏆' : t.made_playoffs ? '🏈' : ''}
                      {t.name && <span className={styles.teamName}>{t.name}</span>}
                    </div>
                    <div className={styles.teamMeta}>
                      {t.mode === 'pro' ? 'Pro' : 'Casual'} · OVR {t.ovr}
                    </div>
                  </div>
                  <div className={styles.teamDate}>{formatDate(t.saved_at)}</div>
                </div>
              );
            })}
            {savedTeams.length > 3 && (
              <button
                style={{ background: 'none', border: 'none', color: '#e31837', fontWeight: 700, fontSize: 12, cursor: 'pointer', width: '100%', textAlign: 'center', marginTop: 8 }}
                onClick={() => setShowAll(v => !v)}
              >
                {showAll ? 'Show less ↑' : `See all ${savedTeams.length} saved teams →`}
              </button>
            )}
          </>
        )}
      </div>

      {/* Settings (owner only) */}
      {isOwn && user && (
        <div className={styles.settingsRow}>
          <span className={styles.settingsLabel}>⚙️ Account Settings</span>
          <div className={styles.settingsActions}>
            <button className={styles.settingsLink} onClick={handleSignOut}>
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
