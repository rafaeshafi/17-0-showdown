/** Preset NFL-themed avatars. id must match avatar_id in the profiles table. */
export const AVATARS = [
  { id: 'football',   emoji: '🏈', label: 'Football'   },
  { id: 'trophy',     emoji: '🏆', label: 'Trophy'     },
  { id: 'helmet',     emoji: '⛑️',  label: 'Helmet'     },
  { id: 'star',       emoji: '⭐', label: 'Star'       },
  { id: 'goat',       emoji: '🐐', label: 'G.O.A.T.'  },
  { id: 'fire',       emoji: '🔥', label: 'Fire'       },
  { id: 'lightning',  emoji: '⚡', label: 'Lightning'  },
  { id: 'crown',      emoji: '👑', label: 'Crown'      },
];

/** Returns the avatar object for a given id, falling back to Football */
export function getAvatar(id) {
  return AVATARS.find(a => a.id === id) ?? AVATARS[0];
}
