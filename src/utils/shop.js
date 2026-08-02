import { supabase } from './supabase.js';

const MESSAGES = {
  insufficient_coins: 'Not enough coins yet.',
  not_owned:          "You don't own that avatar.",
  unknown_avatar:     'That avatar is unavailable.',
  not_signed_in:      'Sign in to use the Locker Room.',
};

/** Maps a Postgres error into a short, user-facing string. */
function friendlyError(error) {
  const key = Object.keys(MESSAGES).find(k => error?.message?.includes(k));
  return MESSAGES[key] ?? 'Something went wrong — try again.';
}

/**
 * Buys a premium avatar and equips it. Balance check and deduction happen
 * server-side in one transaction, so the price can't be tampered with.
 * Returns { profile } on success, { error } on failure.
 */
export async function purchaseAvatar(avatarId) {
  if (!supabase) return { error: 'Store unavailable.' };
  const { data, error } = await supabase.rpc('purchase_avatar', { p_avatar_id: avatarId });
  if (error) return { error: friendlyError(error) };
  return { profile: data };
}

/**
 * Equips an avatar the user already owns (or a free one).
 * Returns { profile } on success, { error } on failure.
 */
export async function equipAvatar(avatarId) {
  if (!supabase) return { error: 'Store unavailable.' };
  const { data, error } = await supabase.rpc('equip_avatar', { p_avatar_id: avatarId });
  if (error) return { error: friendlyError(error) };
  return { profile: data };
}
