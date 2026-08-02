/**
 * Preset avatars. id must match avatar_id in the profiles table.
 * cost 0 = free for everyone; cost > 0 = bought with coins in the Locker Room.
 * NOTE: costs mirror the avatar_cost() SQL function — keep both in sync.
 */
export const AVATARS = [
  // Free
  { id: 'football',   emoji: '🏈', label: 'Football',   cost: 0 },
  { id: 'trophy',     emoji: '🏆', label: 'Trophy',     cost: 0 },
  { id: 'helmet',     emoji: '⛑️',  label: 'Helmet',     cost: 0 },
  { id: 'star',       emoji: '⭐', label: 'Star',       cost: 0 },
  { id: 'goat',       emoji: '🐐', label: 'G.O.A.T.',   cost: 0 },
  { id: 'fire',       emoji: '🔥', label: 'Fire',       cost: 0 },
  { id: 'lightning',  emoji: '⚡', label: 'Lightning',  cost: 0 },
  { id: 'crown',      emoji: '👑', label: 'Crown',      cost: 0 },
  // Locker Room
  { id: 'beast',      emoji: '💪', label: 'Beast Mode', cost: 750  },
  { id: 'ice',        emoji: '🧊', label: 'Ice Cold',   cost: 750  },
  { id: 'rocket',     emoji: '🚀', label: 'Moonshot',   cost: 1500 },
  { id: 'skull',      emoji: '💀', label: 'Enforcer',   cost: 1500 },
  { id: 'shark',      emoji: '🦈', label: 'Shark',      cost: 2500 },
  { id: 'wolf',       emoji: '🐺', label: 'Lone Wolf',  cost: 2500 },
  { id: 'dragon',     emoji: '🐉', label: 'Dragon',     cost: 4000 },
  { id: 'alien',      emoji: '👽', label: 'Alien',      cost: 4000 },
  { id: 'trident',    emoji: '🔱', label: 'Trident',    cost: 6000 },
  { id: 'diamond',    emoji: '💎', label: 'Diamond',    cost: 6000 },
];

/** Avatars every account starts with. */
export const FREE_AVATARS = AVATARS.filter(a => a.cost === 0);

/** Returns the avatar object for a given id, falling back to Football */
export function getAvatar(id) {
  return AVATARS.find(a => a.id === id) ?? AVATARS[0];
}

/** True if the profile can equip this avatar (free, or already purchased). */
export function ownsAvatar(avatar, profile) {
  return avatar.cost === 0 || (profile?.owned_avatars ?? []).includes(avatar.id);
}
