# Lamba — Mobile App

Lamba is a devotional app that helps people grow in the Word, one day at a time.
Users pick what they want to grow in (Bible, prayer, sermons), keep a daily streak
with Lamb, the mascot, and can do it together with friends, family or a prayer
partner through Circles.

This repo is the React Native (Expo) app. The API lives in the `lamba-api` repo
(NestJS + Prisma).

---

## Tech stack

| Area          | In use now                                                        |
| ------------- | ----------------------------------------------------------------- |
| Framework     | React Native + Expo SDK 58 (Expo Go for most screens, dev builds) |
| Navigation    | Expo Router (file-based routing, `Stack.Protected` auth gate)     |
| Styling       | Tailwind via NativeWind 4, tokens from the Figma variables        |
| Forms         | React Hook Form + Zod + `@hookform/resolvers`                     |
| App state     | Zustand, saved to AsyncStorage with `persist`                     |
| Safe areas    | react-native-safe-area-context                                    |
| Notifications | expo-notifications (daily local reminder)                         |
| Icons         | Solar icon set (`@solar-icons/react-native`)                      |
| Bible text    | KJV bundled in the app (`src/data/kjv/`), one JSON file per book  |
| Read aloud    | expo-speech                                                       |
| Sermons       | YouTube via react-native-youtube-iframe                           |
| Share images  | react-native-view-shot + expo-sharing (needs a dev build)         |
| Auth          | Fake API in `src/lib/api/auth.ts` (demo account in `users.json`)  |

Planned, once the API exists:

| Area         | Plan                                                                  |
| ------------ | --------------------------------------------------------------------- |
| Server data  | TanStack Query (installed, not wired up yet)                          |
| Fast storage | MMKV in place of AsyncStorage                                         |
| Offline data | expo-sqlite for the offline activity queue                            |
| Bible text   | YouVersion Platform API **through our NestJS API**, KJV kept as the offline fallback |
| Auth         | Email + password, Google, Apple via our API                           |

What the backend needs to provide is written up in [docs/backend.md](docs/backend.md).

Demo sign-in: `demo@lamba.app` / `Lamba123!`

---

## Features

### 1. Onboarding and sign-up

1. Welcome
2. What do you want to grow in? (Bible, Prayer, Sermons — one, two or all three)
3. Pick a quiet time (used for the daily reminder)
4. What's your name?
5. Create an account: Apple, Google, or email + password
6. Verify email — a gentle prompt; it does not block the user from starting

After the first visit to Today we ask about notifications.

### 2. Today (home)

- A week strip, Monday to Sunday, showing which days were done
- Today's tasks (one card per chosen track); tap a card to start
- Verse of the day card → full verse screen (share, copy, pray, save, read chapter)
- When every task is done: full-day celebration, then streak milestones (7, 30… days)
- Missed day screen
- Bell → notifications inbox

### 3. Library

- **Bible:** continue reading, Old/New Testament sections, books in a section,
  chapter picker, reader (progress bar, read aloud, previous / next, finish),
  highlights, bookmarks, verse actions, share as image, search
- **Sermons:** today's sermon, topics, series, sermon detail, notes after watching
- **My prayers:** active and answered prayer points, add with a suggested verse,
  "God answered!" with testimony, prayer journal, prayer timer

### 4. Circles

Small, invite-only groups doing a challenge together (families, friends or cell
groups, prayer partners). No church-wide circles for now. Create, join with a
code, see who's done today, nudge, stand in the gap, prayer partner, testimony
wall, members and circle settings.

Test codes: `LAMBA-5H3T` (joinable), `LAMBA-9X4P` (full).

### 5. You

Streak, stats, walk calendar, badges. Settings: profile, password, tracks, daily
reminder, notifications, theme, sign out, delete account.

---

## Project structure

Everything inside `src/app/` becomes a screen. Everything else lives beside it in
`src/`.

```
src/
  app/                         Routes (see the route tree below)
  components/                  Shared UI (Button, TextField, Lamb, TopBar…)
    bible/ circles/ milestone/ notifications/ prayer/ sermons/ today/ you/
    icons/
  data/                        Bundled data: KJV, books, sections, sermons,
                               circles, notifications, verses (fake data until
                               the API exists)
  hooks/                       useThemeColor, useCompleteTask, useAskForReminders
  lib/                         Helpers: bible, circles, dates, notifications,
                               sermons, verse-of-the-day…
    api/                       Fake API (auth)
  providers/                   ThemeProvider
  schemas/                     Zod schemas for forms
  stores/                      Zustand stores, each saved under a "lamba-*" key
  theme/                       Colours matching the Figma variables
assets/
  lamb/                        Lamb poses
  brand/ decor/ images/
docs/
  backend.md                   What the API needs to provide
```

Every saved store must be listed in `persistedStores` in `src/app/_layout.tsx`, so
the splash screen waits for it to load. Reset it in `clearLocalData()` in
`src/stores/settings.ts` too.

### Route tree

How the screens connect. Groups in `( )` don't appear in the URL. There is no
`index.tsx` at the root: `Stack.Protected` in `src/app/_layout.tsx` sends signed-out
users to onboarding / auth and signed-in users to the tabs.

```
(onboarding)                         first open only
├── /welcome
├── /what-to-grow
├── /quiet-time
└── /name ─────────────────────────► (auth)/create-account

(auth)
├── /create-account                  Apple · Google · Email
│     └── /sign-up-email ──► /verify-email (skippable) ──► (tabs)
├── /sign-in ──────────────────────► (tabs)
│     └── /forgot-password ──► /check-email ──► /reset-password ──► /sign-in

(tabs)                               bottom nav
├── /                                Today
│     ├── Bible card ──────────────► /bible/[book]/[chapter]
│     ├── Prayer card ─────────────► /prayer/session
│     ├── Sermon card ─────────────► /sermons/[id]
│     ├── Verse card ──────────────► /verse-of-the-day
│     ├── bell ────────────────────► /notifications
│     └── all done ────────────────► /full-day ──► /streak-milestone
├── /library                         Bible home (continue reading, testaments)
│     ├── /library/bible             all sections
│     ├── /library/sermons
│     └── /library/prayers
├── /circles
└── /you
      ├── bell ────────────────────► /notifications
      └── gear ────────────────────► /settings

/bible
├── /bible/sections/[id]             books + chapters, e.g. /bible/sections/gospels
├── /bible/[book]/[chapter]          reader, e.g. /bible/JHN/3?verse=16
├── /bible/highlights                highlights and bookmarks
├── /bible/search
└── /bible/share                     verse as an image

/sermons
├── /sermons/[id]                    player + details
├── /sermons/[id]/notes
└── /sermons/series/[id]

/prayer
├── /prayer/session                  timer
├── /prayer/settings
├── (/new-prayer)                    add a prayer point (sheet, root stack)
├── /prayer/[id]                     one prayer point
├── /prayer/answered/[id]            "God answered!"
└── /prayer/journal

/circles
├── /circles/new ──► /circles/new/challenge ──► /circles/[id]/invite?step=new
├── /circles/join ──► /circles/join/accept  (or /circles/join/full)
├── /circles/challenges
└── /circles/[id]
      ├── /partner
      ├── /gap                       stand in the gap
      ├── /member/[memberId]         sheet
      ├── /members
      ├── /testimonies ──► /new-testimony
      ├── /invite
      └── /settings ──► /rename · /challenge · /leave · /delete

/settings
├── /settings/profile
├── /settings/password
├── /settings/tracks
├── /settings/reminder
├── /settings/notifications
├── /settings/walk
├── /settings/badges
└── /settings/delete-account ──► /delete-confirm ──► /deleted

/notifications

(modals)                             open on top of any screen
├── /full-day
├── /streak-milestone
├── /missed-day
├── /verse-of-the-day
├── /notification-permission
└── /widget-prompt
```

Bible books use USFM codes in URLs and saved data: `GEN`, `JHN`, `PSA`, `1CO`,
`SNG`… (the same codes YouVersion uses). Lookups ignore case.

### Deep links

The app scheme is `lambapp://`.

| Link                                       | Opens                        |
| ------------------------------------------ | ---------------------------- |
| `lambapp://circles/join?code=LAMBA-7Q2K`   | Join a Circle (invite links) |
| `lambapp://bible/JHN/3?verse=16`           | A chapter at a verse         |
| `lambapp://prayer/session`                 | Prayer timer                 |
| `lambapp://`                               | Today                        |

Invite links should later also work as `https://lamba.app/join/LAMBA-7Q2K` so they
open the app if installed, or the store if not.

### Naming

- Route files: `kebab-case.tsx` (they become the URL, e.g. `/sign-in`)
- Components: `PascalCase.tsx`
- Hooks: `useSomething.ts`

---

## Offline and sync

Today everything is saved on the phone, so the whole app works offline. When the
API exists, the plan is:

1. Every action (chapter read, prayer finished, sermon noted) is saved to SQLite
   with an ID created on the phone.
2. When the phone is online, the queue is sent to `POST /sync`.
3. The server saves each event once, recalculates the streak and returns it.
4. The app shows "Synced 3 activities" and updates Today.

The server becomes the source of truth for streaks. See [docs/backend.md](docs/backend.md).

---

## Getting started

```bash
git clone <repo-url> lamba-app
cd lamba-app
npm install
npx expo start
```

Add native packages with `npx expo install` (not `npm install`) so Expo picks the
version that matches the SDK:

```bash
npx expo install react-native-safe-area-context
```

The app is wrapped in `SafeAreaProvider` in `src/app/_layout.tsx`. On screens, use
`SafeAreaView` from `react-native-safe-area-context` (not the one from
`react-native`), or `useSafeAreaInsets()` for things like the floating Bible
reader controls which sit above the home indicator.

Share images, the native splash, Google and Apple sign-in and widgets need a\ndevelopment build:

```bash
npx expo run:ios
npx expo run:android
```

### Environment variables

None yet. When the API exists, add `EXPO_PUBLIC_API_URL` and the Google client IDs.
Do not put secrets in them: anything starting with `EXPO_PUBLIC_` ships inside the
app. The YouVersion key stays on the server.

---

## Scripts

| Command                   | Does                      |
| ------------------------- | ------------------------- |
| `npm start`               | Start the Expo dev server |
| `npm run ios` / `android` | Open in a simulator       |
| `npm run lint`            | ESLint                    |
| `npx tsc --noEmit`        | TypeScript check          |

---

## Design

Screens, components and tokens are in the Lamba Figma file. Colours, spacing and
radius in `src/theme/` and `src/global.css` should match the Figma variables (Light and Dark).
