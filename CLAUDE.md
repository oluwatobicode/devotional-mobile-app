# CLAUDE.md — Lamba (lamb-app)

This file governs how Claude works in this repository. Read it fully at the start of every session before writing anything.

@AGENTS.md

(`AGENTS.md` holds the Expo rules: check the SDK version, read the versioned docs, `npx expo install`, never edit `ios/`/`android/`, lint + typecheck before done. They apply here in full.)

---

## What this project is

Lamba is a **devotional mobile app** (Expo / React Native) that helps people grow in the Word one day at a time. Users pick what they want to grow in (**Bible, Prayer, Sermons**: one, two or all three), keep a daily streak with **Lamb** (the mascot), and can do it together with friends, family or a prayer partner through **Circles**.

This repo is only the app. The API is a separate repo, `lamba-mobile-app-backend` (NestJS + Prisma). What the real API does today is in `docs/api-handoff.md`; **where it and `docs/backend.md` disagree, `api-handoff.md` wins.**

The owner is **learning React Native by building this app**. Explanations matter as much as the code.

---

## The working rules (follow these every time)

1. **The owner commits and pushes. Claude never does.** No `git commit`, `git push`, or new branches. Read-only git (`status`, `diff`, `log`) is fine. When work is done, list the changed files.
2. **Claude builds it directly**: screens, components, hooks, stores, config and docs (owner's call, 2026-12-14). Typecheck and lint before calling it done, and explain any new idea in plain words in the reply.
3. **Review what the owner writes.** When they paste their own code, review it honestly: say what's wrong and why, don't just rewrite it silently.
4. **Push back, directly.** If something is wrong, contradicts a decision below, or brings back a problem already fixed, say so plainly.
5. **Don't fill gaps with assumptions.** If a design, an API shape or a flow is unclear, ask. Don't pick an answer and carry on as if it were settled.
6. **Respect the final call, once made.** Give the honest tradeoff once, then commit to the owner's choice and stop relitigating it.
7. **Plan first for anything bigger than one screen or one small fix.** Start once the owner approves.
8. **Plain words, no jargon.** Explain like a teammate, not a textbook.
9. **Don't over-engineer.** Build what the current phase needs (see Open items).

---

## Stack

- **Expo SDK 58**, React Native 0.88, React 19.3, TypeScript 6. React Compiler and typed routes are on (`app.json` → `experiments`). Development builds (`expo-dev-client`): Google/Apple sign-in, widgets, share images and the native splash don't work in Expo Go.
- **Navigation:** Expo Router, routes in `src/app/`. The root layout gates with `Stack.Protected`: `(onboarding)` + `(auth)` when signed out; `(tabs)`, `bible`, `prayer`, `sermons`, `circles`, `settings`, `notifications`, `new-prayer` (form sheet on iOS) and `(modals)` (full-screen) when signed in. `link/` (email deep links) is reachable either way.
- **Styling:** NativeWind 4.2 + Tailwind **3.4** (not v4). Colours live in `src/theme/colors.js`; `ThemeProvider` switches Light/Dark with NativeWind `vars()`. Token naming: Figma `color/<group>/<name>` → `<group>-<name>`, so classes look like `text-text-primary`, `bg-bg-card`.
- **Fonts:** Bricolage Grotesque (headings), Inter (body), Literata (Bible text), Kalam (Lamb's handwriting).
- **Icons:** Solar (`@solar-icons/react-native`).
- **Forms:** React Hook Form + Zod 4 + `@hookform/resolvers`; schemas in `src/schemas/`.
- **Server data:** ONE axios instance (`src/api/axiosinstance.ts`) + TanStack Query.
- **App state:** Zustand, persisted to AsyncStorage via `src/stores/storage.ts`.
- **Tokens:** `expo-secure-store` (`src/api/tokens.ts`), never AsyncStorage.
- **Other:** expo-notifications (daily local reminder), expo-speech (read aloud), react-native-youtube-iframe (sermons), view-shot + expo-sharing (share images), expo-widgets (4 home/lock-screen widgets defined in `app.json`).
- **Bible text:** KJV bundled in `src/data/kjv/`, one JSON per book. YouVersion later, **through the backend only** (the key never ships in the app).

---

## Folder layout

```
src/
├── app/         # routes only: every file is a screen, _layout.tsx = navigator
├── api/         # axiosinstance.ts, queryClient.ts, tokens.ts
├── hooks/       # React Query hooks per area (hooks/auth/, hooks/account/) + plain hooks
├── stores/      # Zustand stores, one per area (auth, progress, bible, prayer, plans, ...)
├── lib/         # plain logic, no React (dates, progress/streaks, bible, sermons, apiMessage, ...)
├── components/  # shared UI (Screen, Button, TextField, Lamb, LambSays, ...) + per-feature folders
├── data/        # bundled JSON (kjv, plans, sermons, circles, ...) + types.ts
├── schemas/     # Zod form schemas
├── theme/       # colors.js, css-vars.js
├── types/       # api.ts (envelope + response types)
├── widgets/     # widget UI per platform
└── providers/   # ThemeProvider
```

Non-route code never goes in `src/app/`.

---

## Coding conventions

- **API calls (owner's pattern, from Warden's frontend):** screens only call React Query hooks, never `api` directly. New endpoint → a hook in `src/hooks/<area>/` using `api` from `@/api/axiosinstance`, with its query keys exported next to it (like `authKeys`). Screens use `mutation.mutate(input, { onSuccess, onError })` and `isPending`. Read errors with `apiMessage` / `isApiError` from `@/lib/apiMessage`. **Branch on the error `code`, not the HTTP status** (several codes share 401/400).
- **Envelopes:** success is `{ data }`, error is `{ error: { code, message } }`. `unwrap` strips it; base URL is `${EXPO_PUBLIC_API_URL}/v1`.
- **Token refresh runs one at a time** (the shared `refreshing` promise). Two refreshes with the same token count as a replay and the server ends the session. Don't add a second refresh path.
- **Never sign out on a 503.** `MAINTENANCE` shows the maintenance screen; `AUTH_UNAVAILABLE` says "try again". Sign-out happens only on 401 `SESSION_EXPIRED` / `UNAUTHORIZED` / `ACCOUNT_NOT_FOUND` (`queryClient.ts`).
- **Comments: one short lowercase line above each function, component, hook or screen**, saying what it is (`// sign-in with apple`). No JSDoc, no comments inside bodies or JSX, no "Figma 1.8" labels. The "why" goes in the chat reply, not the code.
- **Safe areas:** `SafeAreaView` / `useSafeAreaInsets` from `react-native-safe-area-context`, never the one from `react-native`.
- **Secrets:** anything `EXPO_PUBLIC_*` ships inside the app, so no secrets there. Env lives in `.env.local` (see `.env.example`); restart `npx expo start` after changing it, and rebuild after changing the Google iOS client id (it adds a config plugin in `app.config.ts`).
- **Native config** goes in `app.json` / `app.config.ts` plugins. `ios/` and `android/` are generated and gitignored.

---

## Design

Figma file key `xrSL5AVYpzGAjBkom1xKK5` (Screens page `34:1233`), variable collection "Lamba" with Light and Dark modes. Screens should match Figma; colours/spacing/radius in `src/theme/` and `src/global.css` should match its variables. Welcome = design **1.2** (not 1.1A/B/C). Onboarding follows the Figma order; the step-by-step build plan is `docs/onboarding-plan.md`.

---

## Data model status

**Wired to the real API (done):** email sign-up/sign-in, Google + Apple sign-in, verify-email and reset-password links (`src/app/link/`), resend verification, `/me` (profile, `signInMethods`), change password, delete account (password or fresh provider token), sign-out, app status (force update / maintenance), device headers and time zone, sermons (`GET /sermons` with ETag, `GET /sermons/today`, saved in `useSermonCatalog`), and **sync** (`/sync/push`, `/sync/pull`).

**How sync works (built 2026-12-15, rules in `docs/api-handoff.md` section 7):**
- Every store action that changes synced data calls `queueChange()` (or `touchPreferences()`) from `src/stores/outbox.ts`. The outbox is saved on the phone, keyed by the server's row key; a new change for a key replaces the queued one in place.
- `src/api/sync.ts` runs one sync at a time (push, then pull): on launch, sign-in, foreground, reconnect, and 3 s after a local change. Backoff on network errors / 5xx, `Retry-After` on 429, pauses on maintenance, never signs out on 503.
- `src/lib/sync-data.ts` turns stores into changes (first upload) and pulled rows back into stores. **Pulled rows are written with `setState`, never through store actions**, so applying a pull never queues anything.
- The outbox remembers which account owns this phone's data (`owner`). Same account signing back in: everything kept. A different account: local data and outbox are wiped first. Account deletion: wiped.
- Prayer is ticked by the session (`addSession`), never by a `dayTrack`. A chapter read waits 5 s in the outbox so the undo toast can cancel it.
- Today shows the server's streak when nothing that changes it is still waiting, and runs the missed-day check only after the first sync (`useSync().ready`).
- The streak cases in `lamba-mobile-app-backend/test/fixtures/streak-cases.json` pass against `src/lib/progress.ts` (45/45, 2026-12-15). Rerun them when streak rules change.

**How Phase 4 works (built 2026-12-15, handoff sections 4.6 to 4.11):**
- Reading plans and challenges come from `GET /plans`, `/plans/mine` and `/challenges` (ETag), saved in `useCatalog` (`src/stores/catalog.ts`); the bundled files are only the first-launch fallback. Screens read them with `usePlanList` / `usePlan` / `useChallenges`; after a sync, `loadMissingPlans()` fetches `/plans/mine` if the user is on a plan the phone doesn't know.
- Circles live on the server. `useCircles` only keeps what the server last sent (for offline), plus `gapThanked` and `pendingCover`. `fromServer()` maps your user id to `ME`. Hooks: `src/hooks/circles/useCircles.ts` (circle, invites, members, nudges) and `useCircleWall.ts` (testimonies, requests). Open circles refetch after every sync.
- Create actions send an `Idempotency-Key` through `useAction` (`src/hooks/useAction.ts`): one key per tap, reused on its automatic retries.
- Stand in the gap: tapping it only saves `pendingCover`. "Amen" in the prayer session attaches the session id; after the session is pushed, `sendPendingCover()` in `src/api/circles.ts` sends `POST /circles/:id/gaps`.
- Inbox items come from the server (sync pull, `GET /me/inbox`, and `data.inboxItem` on a push). Read/dismiss of `srv-` items queues an `inboxItem` change. Local `milestone-<days>` items are replaced by the server's.
- Push token: `startPush()` in `src/api/push.ts` registers on launch, sign-in, permission grant and token change; sign-out sends `DELETE /me/push-token` first. Needs a dev build on a real phone plus FCM / APNs credentials (handoff 4.7a step 2).

**How Phases 5 and 6 work (built 2026-12-18, handoff section 1):**
- `403 ACCOUNT_SUSPENDED` (sign-in or refresh) is caught in `onApiError`: it keeps the message in `useAuth().suspended`, ends the local session, and the onboarding layout sends the user to sign-in, which shows it in a card (no "Forgot password"). A successful sign-in clears it.
- Reporting: `useReport` in `useCircleWall.ts` posts `/reports` with an Idempotency-Key and hides a reported testimony or request for the reporter. The sheet is `circles/[id]/report?type=&target=`, opened from the ⋯ on others' testimonies and requests, a member's sheet, and circle settings (not the owner).
- `notifications.announcements` ("News from Lamba") and `personalWord` (sent as `personalWordOptIn`) live in `useSettings` and go in every `preferences` change.
- Word of the day: `useWordOfTheDay(date)` loads `/me/word-of-the-day` into `useWord` (kept per date, last 4 days); the bundled pick is the fallback. `wordFor(date)` feeds the widgets. `useWordFeedback` sends saved / shared / spoke_to_me.
- Translations: `useBibleVersion` holds the pick (null = bundled KJV). `useChapterText` loads online chapters through React Query only, kept in memory for the `Cache-Control` max-age and never saved (licence). The copyright shows under every online chapter. Picker: `bible/translation`.

**Prayer Live Activity (iOS only, built 2026-12-21):** the prayer timer shows on the lock screen and in the Dynamic Island. Layout: `PrayerActivity` in `src/widgets/widgets.ios.tsx` (counts down by itself with `timerInterval`, so it needs no updates while locked). Start / update / end: `src/lib/prayer-activity.ts`, called from `prayer/session.tsx` (starts on first play, Amen shows "done" for 2 minutes). The timer lives in `usePrayerTimer` (`src/stores/prayer-timer.ts`, memory only), so leaving the screen keeps it running; a killed app starts fresh and clears old activities. Sermons are not included: the YouTube player stops in the background.

**Hardening (block 6.4, built 2026-12-21):** invite codes are `LAMBA-XXXX-XXXX` (old 4-letter ones still work; `normalizeCode` / `isCompleteCode` / `tidyCodeInput` in `src/lib/circles.ts`). `503 SERVER_BUSY` is retried after `Retry-After` with backoff and jitter (`src/lib/retry.ts`: React Query, `useAction` with the same key, and the sync outbox keeps its batch); never a sign-out. `postKeyed` returns `null` on an `Idempotent-Body: omitted` replay and the caller refetches the circle. `SYNC_LIMIT_REACHED` is dropped from the outbox with one toast; `TESTIMONY_LOCKED` shows a toast.

**Still local only:** the per-phone things that don't sync (recent lists, large text, the Bible translation pick).

---

## Commands

```bash
npx expo start          # dev server
npx expo run:ios        # dev build, iOS
npx expo run:android    # dev build, Android (USB phone: adb reverse tcp:3000 tcp:3000)
npx expo lint           # lint
npx tsc --noEmit        # typecheck
npx expo install <pkg>  # add packages, never npm install <pkg>
```

Run lint and typecheck before calling anything done.

---

## Open items (do not build past these without confirmation)

- **Production / staging API URLs** and whether an https link page (`APP_WEB_URL`) exists. Without it, email buttons are `lambapp://` links that some mail clients drop.
- **"Confirm with Google / Apple" state** on delete-account and email-change screens (Figma 8.10, 8.7) isn't designed yet.
- **Lost refresh response** ends the session (no reuse window on the backend). Accepted or not: undecided.
- **Which screens to build next**: the owner's team decides.

---

## Default posture for Claude

Before changing anything, check it against this file, `AGENTS.md`, `docs/api-handoff.md` and the Expo docs for SDK 58. Flag contradictions directly: a screen calling `api` directly, a second refresh path, sign-out on a 503, tokens in AsyncStorage, long comments. Explain the reasoning behind any pushback in plain words. Never commit.
