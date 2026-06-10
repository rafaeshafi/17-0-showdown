import { useState } from 'react';
import { useAuth } from '../hooks/useAuth.jsx';
import { supabase } from '../utils/supabase.js';
import styles from './FeedbackModal.module.css';

const TYPES = [
  { id: 'bug',     label: '🐛 Bug',     desc: 'Something is broken' },
  { id: 'feature', label: '✨ Feature',  desc: 'Idea or improvement' },
  { id: 'general', label: '💬 General',  desc: 'Anything else' },
];

export default function FeedbackModal({ onClose }) {
  const { user, profile } = useAuth();
  const [type,    setType]    = useState('bug');
  const [name,    setName]    = useState(profile?.username ?? '');
  const [message, setMessage] = useState('');
  const [busy,    setBusy]    = useState(false);
  const [done,    setDone]    = useState(false);
  const [error,   setError]   = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (!message.trim()) { setError('Please write something before submitting.'); return; }
    setBusy(true);
    setError('');
    try {
      const { error: err } = await supabase.from('feedback').insert({
        type,
        message: message.trim(),
        username: name.trim() || null,
        user_id: user?.id ?? null,
        page: 'landing',
      });
      if (err) throw err;
      setDone(true);
    } catch {
      setError('Failed to send — please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className={styles.modal}>
        {/* Header */}
        <div className={styles.header}>
          <div>
            <div className={styles.title}>Send Feedback</div>
            <div className={styles.subtitle}>Help us make 17-0 better 🏈</div>
          </div>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Close">✕</button>
        </div>

        {done ? (
          <div className={styles.success}>
            <div className={styles.successIcon}>🙌</div>
            <div className={styles.successTitle}>Thanks — we got it!</div>
            <p className={styles.successText}>
              Your feedback goes straight to the developer. Bug reports especially help us ship fixes fast.
            </p>
            <button className={styles.submitBtn} onClick={onClose}>Close</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className={styles.form}>
            {/* Bug callout — only shown when bug type is selected */}
            {type === 'bug' && (
              <div className={styles.bugCallout}>
                <span className={styles.bugIcon}>🐛</span>
                <span>Found a bug? <strong>Reporting it is the single most important thing you can do</strong> to help improve the game.</span>
              </div>
            )}

            {/* Type selector */}
            <div className={styles.typeRow}>
              {TYPES.map(t => (
                <button
                  key={t.id}
                  type="button"
                  className={`${styles.typeBtn} ${type === t.id ? styles.typeBtnActive : ''}`}
                  onClick={() => setType(t.id)}
                >
                  <span className={styles.typeBtnLabel}>{t.label}</span>
                  <span className={styles.typeBtnDesc}>{t.desc}</span>
                </button>
              ))}
            </div>

            {/* Name */}
            <div className={styles.field}>
              <label className={styles.label}>Your name <span className={styles.optional}>(optional)</span></label>
              <input
                className={styles.input}
                placeholder="Anonymous"
                value={name}
                maxLength={30}
                onChange={e => setName(e.target.value)}
              />
            </div>

            {/* Message */}
            <div className={styles.field}>
              <label className={styles.label}>
                {type === 'bug' ? 'Describe the bug — what happened and when?' : 'Your message'}
              </label>
              <textarea
                className={styles.textarea}
                placeholder={
                  type === 'bug'
                    ? 'e.g. "The Save button on the Results screen doesn\'t respond on mobile..."'
                    : type === 'feature'
                    ? 'e.g. "It would be great if I could..."'
                    : 'Tell us anything...'
                }
                value={message}
                onChange={e => { setMessage(e.target.value); if (error) setError(''); }}
                rows={4}
                maxLength={1000}
                required
              />
              <div className={styles.charCount}>{message.length}/1000</div>
            </div>

            {error && <p className={styles.error}>{error}</p>}

            <button className={styles.submitBtn} type="submit" disabled={busy || !message.trim()}>
              {busy ? 'Sending…' : 'Send Feedback'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
