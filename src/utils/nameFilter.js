/**
 * Username validation + profanity filter for leaderboard entries.
 * Rules: 3–20 chars, alphanumeric + underscore, no slurs/profanity.
 */

const BLOCKED = [
  'fuck', 'shit', 'bitch', 'cunt', 'dick', 'cock', 'pussy', 'fag', 'faggot',
  'nigger', 'nigga', 'retard', 'spic', 'chink', 'kike', 'gook', 'slut',
  'whore', 'bastard', 'prick', 'twat', 'wank', 'arse', 'asshole', 'jackass',
  'dipshit', 'motherfuck', 'bullshit', 'dumbass', 'shithead', 'cumshot',
];

// Normalise leet-speak so 'sh1t', '$hit', etc. are caught
function normalize(s) {
  return s.toLowerCase()
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/@/g, 'a')
    .replace(/5/g, 's')
    .replace(/\$/g, 's')
    .replace(/!/g, 'i')
    .replace(/7/g, 't')
    .replace(/_/g, '');
}

/**
 * Validate a leaderboard username.
 * @param {string} name
 * @returns {{ ok: boolean, error?: string }}
 */
export function validateUsername(name) {
  if (!name || typeof name !== 'string') return { ok: false, error: 'Enter a username' };
  const t = name.trim();
  if (t.length < 3)  return { ok: false, error: 'Min 3 characters' };
  if (t.length > 20) return { ok: false, error: 'Max 20 characters' };
  if (!/^[a-zA-Z0-9_]+$/.test(t)) return { ok: false, error: 'Letters, numbers & _ only' };
  const norm = normalize(t);
  for (const w of BLOCKED) {
    if (norm.includes(w)) return { ok: false, error: 'Username not allowed' };
  }
  return { ok: true };
}
