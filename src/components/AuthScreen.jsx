import { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth.jsx';
import AvatarPicker from './AvatarPicker.jsx';
import { validateUsername } from '../utils/nameFilter.js';
import styles from './AuthScreen.module.css';

/**
 * Full-screen sign-up / sign-in form.
 * Props:
 *   onSuccess   — called after successful auth (returns player to previous screen)
 *   onBack      — called when player taps "Back" without authenticating
 *   returnLabel — short label shown in the CTA, e.g. "save your team" (optional)
 */
export default function AuthScreen({ onSuccess, onBack, returnLabel }) {
  const { signUp, signIn, user } = useAuth();

  // Auto-advance when the confirmation link signs the user in (PKCE redirect)
  useEffect(() => {
    if (user) onSuccess?.();
  }, [user]);

  const [tab,       setTab]       = useState('signup'); // 'signup' | 'signin'
  const [username,  setUsername]  = useState('');
  const [email,     setEmail]     = useState('');
  const [password,  setPassword]  = useState('');
  const [avatarId,  setAvatarId]  = useState('football');
  const [busy,      setBusy]      = useState(false);
  const [error,     setError]     = useState('');
  const [success,   setSuccess]   = useState('');

  function reset() {
    setError('');
    setSuccess('');
  }

  async function handleSignUp(e) {
    e.preventDefault();
    reset();
    const { ok, error: usernameError } = validateUsername(username);
    if (!ok) { setError(usernameError); return; }
    if (password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    setBusy(true);
    try {
      const { error: err } = await signUp({ email: email.trim(), password, username: username.trim(), avatarId });
      if (err) { setError(err.message); return; }
      setSuccess("Confirmation email sent! Check your inbox (and junk/spam folder). Clicking the link will sign you in automatically.");
      setTab('signin');
    } finally {
      setBusy(false);
    }
  }

  async function handleSignIn(e) {
    e.preventDefault();
    reset();
    setBusy(true);
    try {
      const { error: err } = await signIn({ email: email.trim(), password });
      if (err) { setError(err.message); return; }
      onSuccess?.();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.screen}>
      <div className={styles.card}>
        <div className={styles.logo}>17—0</div>

        {returnLabel && (
          <p className={styles.hint}>Create an account to {returnLabel}</p>
        )}

        <div className={styles.tabs}>
          <button
            className={`${styles.tab} ${tab === 'signup' ? styles.tabActive : ''}`}
            onClick={() => { setTab('signup'); reset(); }}
          >
            Sign Up
          </button>
          <button
            className={`${styles.tab} ${tab === 'signin' ? styles.tabActive : ''}`}
            onClick={() => { setTab('signin'); reset(); }}
          >
            Sign In
          </button>
        </div>

        {error   && <p className={styles.error}>{error}</p>}
        {success && <p className={styles.success}>{success}</p>}

        {tab === 'signup' ? (
          <form onSubmit={handleSignUp} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className={styles.field}>
              <label className={styles.label}>Username</label>
              <input
                className={styles.input}
                placeholder="3–20 chars, letters/numbers/_"
                value={username}
                maxLength={20}
                onChange={e => setUsername(e.target.value)}
                required
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label}>Choose Your Avatar</label>
              <AvatarPicker value={avatarId} onChange={setAvatarId} />
            </div>

            <div className={styles.field}>
              <label className={styles.label}>Email</label>
              <input
                className={styles.input}
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label}>Password</label>
              <input
                className={styles.input}
                type="password"
                placeholder="Min 8 characters"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
            </div>

            <button className={styles.submit} type="submit" disabled={busy}>
              {busy ? 'Creating account…' : 'Create Account'}
            </button>

            <p className={styles.hint}>
              Your email is only used to verify your account and reset your password.
              It&apos;s never shown publicly.
            </p>
          </form>
        ) : (
          <form onSubmit={handleSignIn} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className={styles.field}>
              <label className={styles.label}>Email</label>
              <input
                className={styles.input}
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label}>Password</label>
              <input
                className={styles.input}
                type="password"
                placeholder="Your password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
            </div>

            <button className={styles.submit} type="submit" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign In'}
            </button>
          </form>
        )}

        <button className={styles.backBtn} onClick={onBack} type="button">
          ← Back
        </button>
      </div>
    </div>
  );
}
