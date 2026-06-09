# Accounts System — Design Spec
**Date:** 2026-06-09
**Project:** 17-0 Showdown (17-0-showdown.com)
**Status:** Approved

---

## Overview

Add full user accounts to 17-0 Showdown. Players can create an account with email + password, get a persistent identity, save teams to the cloud, submit to the leaderboard under a verified identity, and view each other's public profiles. The game remains fully playable without an account — auth is only required to save or submit.

---

## 1. Auth System

**Provider:** Supabase Auth (already in the stack — no new vendors).

**Method:** Email + password. Players choose a username at sign-up. Email verification is required before the account is active (prevents bot signups and username squatting).

**Session management:** Supabase JWT, stored in localStorage, auto-refreshed. Handled entirely by the Supabase client — no custom session logic.

**Password policy:** Minimum 8 characters. Players set their own password. Password reset via email link (standard Supabase flow). Change password available in account settings.

**Social login:** Not included in this phase.

**Key behaviour:**
- The game is fully playable without logging in.
- Auth is only prompted when a player tries to submit their score or save a team after a run.
- The old freetext username field in `LbEntry.jsx` is replaced by an auth gate.

---

## 2. Database Schema

### New: `profiles` table
Linked 1-to-1 with Supabase's `auth.users`. Created automatically via a database trigger on user sign-up.

```sql
CREATE TABLE profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username    TEXT UNIQUE NOT NULL,
  avatar_id   TEXT NOT NULL DEFAULT 'helmet-default',
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
```

### New: `saved_teams` table
Replaces `localStorage` for cloud-synced team storage.

```sql
CREATE TABLE saved_teams (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  saved_at       TIMESTAMPTZ DEFAULT NOW(),
  wins           INTEGER NOT NULL,
  losses         INTEGER NOT NULL,
  ties           INTEGER NOT NULL DEFAULT 0,
  ovr            INTEGER NOT NULL,
  mode           TEXT NOT NULL DEFAULT 'casual',
  era_mode       TEXT NOT NULL DEFAULT 'modern',
  made_playoffs  BOOLEAN DEFAULT FALSE,
  won_super_bowl BOOLEAN DEFAULT FALSE,
  roster         JSONB NOT NULL,
  slots          JSONB NOT NULL,
  results        JSONB,
  config         JSONB
);
```

Maximum 20 saved teams per user enforced in application logic (same limit as today).

### Modified: `leaderboard` table
One new nullable column:

```sql
ALTER TABLE leaderboard ADD COLUMN user_id UUID REFERENCES profiles(id);
```

- Existing 400+ entries: `user_id = NULL`, permanently frozen (cannot be updated). Displayed with a guest marker on the leaderboard.
- New entries: `user_id` set to `auth.uid()`. Upsert key changes from `username` to `user_id`.

---

## 3. Row Level Security (RLS)

All policies enforced at the database level — not just application logic.

| Table | Read | Insert | Update | Delete |
|-------|------|--------|--------|--------|
| `profiles` | Anyone | Auth users (own row only, via trigger) | `auth.uid() = id` | `auth.uid() = id` |
| `saved_teams` | Anyone | `auth.uid() = user_id` | `auth.uid() = user_id` | `auth.uid() = user_id` |
| `leaderboard` | Anyone | Auth users (`auth.uid() = user_id`) | Auth users (`auth.uid() = user_id`) | — |

**Privacy guarantees:**
- Email is stored only in `auth.users` (server-side, Supabase-managed). It is never in `profiles` and is never exposed via any public query.
- `saved_teams` is readable by anyone — teams contain only game data (rosters, results), no PII.
- A user cannot submit or modify a leaderboard entry for another user's `user_id`.

---

## 4. Profile Avatars

Players choose from a curated set of preset NFL-themed avatars (helmets, position icons, era badges) at sign-up. Stored as an `avatar_id` string in `profiles`.

- No image uploads — zero storage cost, zero moderation burden, zero privacy risk.
- Avatar set designed to match the site's visual style.
- New avatars can be added as unlockable rewards in the future (daily challenge phase).

---

## 5. UI Flows

### Sign-up / Login — Dedicated Screen
Triggered when a logged-out player taps "Submit score" or "Save team" on the results screen. Navigates to a full-screen auth view. After successful auth, returns the player to the results screen.

The auth screen handles both sign-up (username + email + password) and sign-in (email + password), toggled by a tab. Password reset link visible on the sign-in tab.

### Profile Page — Owner View
Accessible from a persistent icon in the top nav. Shows:
- Avatar + username + member since date
- Career stats: Runs (red), Best record (gold), SB Wins (green), Top OVR (green)
- Leaderboard rankings per mode + era
- All saved teams (most recent first)
- Account settings: change password, sign out

### Profile Page — Public View
Accessible by clicking any username on the leaderboard. Same layout as owner view with two differences:
- No edit controls
- No account settings

All saved teams are shown — team data is public by design (game data only, no PII).

### Leaderboard Changes
- Legacy entries (guest): shown with a small "🎮" marker, frozen.
- Authenticated entries: shown normally. Username links to their public profile.
- New leaderboard submissions require `auth.uid()`.

---

## 6. Migration Plan

### Leaderboard
Non-destructive. Add `user_id` column (nullable). Existing rows are untouched and remain visible. No data is deleted.

### LocalStorage → Cloud
On first account creation, the app reads `17-0:saved-teams` from localStorage and writes each entry to the `saved_teams` table. Migration runs silently after sign-up. Local data is cleared only after migration confirms success. If migration fails, local data is preserved.

### Auth Context
A `useAuth()` hook wraps the app using the Supabase auth client. Provides `{ user, session, signIn, signUp, signOut }` to all components. No prop-drilling.

### LbEntry Component
The username text field is removed. Logged-in users: score auto-submitted under their account. Logged-out users: see a prompt → "Create an account to submit your score" → navigates to auth screen → returns to results on success.

---

## 7. Out of Scope (This Phase)

- Social login (Google, Discord)
- Email notifications or marketing
- In-game currency or rewards (daily challenge phase)
- Username changes after account creation
- Account deletion UI (can be handled via Supabase dashboard for now)
- Two-factor authentication
