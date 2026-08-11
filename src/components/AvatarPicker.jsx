import { FREE_AVATARS } from '../data/avatars.js';

/**
 * Grid of starter avatars. Calls onChange(avatarId) when one is selected.
 * Premium avatars are unlocked later in the Locker Room, not at signup.
 * Props: value (current avatar_id), onChange (fn)
 */
export default function AvatarPicker({ value, onChange }) {
  return (
    <div style={{
      display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8,
    }}>
      {FREE_AVATARS.map(av => (
        <button
          key={av.id}
          type="button"
          onClick={() => onChange(av.id)}
          title={av.label}
          style={{
            background: value === av.id ? 'rgba(227,24,55,0.25)' : 'rgba(255,255,255,0.04)',
            border: value === av.id ? '2px solid #e31837' : '2px solid rgba(255,255,255,0.08)',
            borderRadius: 10,
            padding: '10px 0',
            fontSize: 24,
            cursor: 'pointer',
            transition: 'border-color 0.15s',
          }}
        >
          {av.emoji}
        </button>
      ))}
    </div>
  );
}
