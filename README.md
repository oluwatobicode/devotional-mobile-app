# Lamba — Mobile App

Lamba is a devotional app that helps people grow in the Word, one day at a time.
Users pick what they want to grow in (Bible, prayer, sermons), keep a daily streak
with Lamb, the mascot, and can do it together with friends, family or a prayer
partner through Circles.

This repo is the React Native (Expo) app. The API lives in the `lamba-mobile-app-backend`
repo (NestJS + Prisma).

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
| Auth          | Lamba API (email, Google, Apple), tokens in expo-secure-store     |
| Server data   | One axios instance (`src/api/`) + TanStack Query hooks (`src/hooks/`) |

Planned:

| Area         | Plan                                                                  |
| ------------ | --------------------------------------------------------------------- |
| Fast storage | MMKV in place of AsyncStorage                                         |
| Offline data | An outbox of unsent changes for sync (see Offline and sync)           |
| Bible text   | YouVersion Platform API **through our NestJS API**, KJV kept as the offline fallback |

What the backend needs to provide is written up in [docs/backend.md](docs/backend.md). What the real
API does today (auth, app status, sermons) is in [docs/api-handoff.md](docs/api-handoff.md).

### Running against the API

1. Copy `.env.example` to `.env.local` and set `EXPO_PUBLIC_API_URL` (locally `http://localhost:3000`).
2. Start the backend (`lamba-mobile-app-backend`).
3. Android phone over USB: `adb reverse tcp:3000 tcp:3000`, so the phone's `localhost` is your Mac.
4. Sign up in the app: there is no demo account any more.

Google sign-in also needs `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` and `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`,
and a new dev build after setting them. Apple sign-in is iPhone only.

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
  data/                        Bundled data: KJV, books, sections, verses, plus
                               offline fallbacks for sermons, reading plans and
                               challenges (the API is the source)
  api/                         axios instance, React Query client, saved tokens
  hooks/                       React Query hooks per area (auth/, account/,
                               circles/, inbox/, catalog/, sermons/) +
                               useThemeColor, useCompleteTask, useAskForReminders…
  lib/                         Helpers: bible, circles, dates, notifications,
                               sermons, verse-of-the-day…
  providers/                   ThemeProvider
  schemas/                     Zod schemas for forms
  stores/                      Zustand stores, each saved under a "lamba-*" key
  theme/                       Colours matching the Figma variables
  types/                       API response types
  widgets/                     Home and Lock Screen widgets
assets/
  lamb/                        Lamb poses
  brand/ decor/ images/
docs/
  api-handoff.md               What the real API does today (wins over backend.md)
  backend.md                   What the API needs to provide
  onboarding-plan.md           Step-by-step onboarding build plan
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

Everything is saved on the phone first, so the app works offline, and sync keeps the
server up to date:

1. Every action (chapter read, prayer finished, sermon noted) is added to an outbox
   saved on the phone (`src/stores/outbox.ts`).
2. A few seconds later, or when the phone is back online, the outbox is sent to
   `POST /v1/sync/push`, and other phones' changes come back from `GET /v1/sync/pull`
   (`src/api/sync.ts`).
3. The server saves each change once, recalculates the streak and returns it.
4. After a backlog, the app shows "Synced 3 activities" and Today uses the server's streak.

The first time an account signs in on a phone with history, that history is uploaded once.
Full rules are in [docs/api-handoff.md](docs/api-handoff.md) (section 7).

Circles, the inbox, reading plans and challenges come from the API (handoff sections 4.6
to 4.11). The phone keeps the last copy so screens still show something offline. Push
notifications need a development build on a real phone, plus FCM (Android) and APNs (iOS)
credentials set up in EAS (handoff section 4.7a).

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

Expo Router already wraps the app in `SafeAreaProvider`. On screens, use
`SafeAreaView` from `react-native-safe-area-context` (not the one from
`react-native`), or `useSafeAreaInsets()` for things like the floating Bible
reader controls which sit above the home indicator.

Share images, the native splash, Google and Apple sign-in and widgets need a
development build:

```bash
npx expo run:ios
npx expo run:android
```

### Environment variables

Copy `.env.example` to `.env.local` (git ignores it) and restart `npx expo start`
after any change.

| Variable                           | What it is                                        |
| ---------------------------------- | ------------------------------------------------- |
| `EXPO_PUBLIC_API_URL`              | Where the Lamba API runs (`http://localhost:3000`) |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | Google sign-in, needed on both phones              |
| `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` | Google sign-in on iPhone; rebuild after setting it |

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
