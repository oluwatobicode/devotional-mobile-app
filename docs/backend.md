# Lamba — what the app needs from the backend

The app currently runs on local data: bundled JSON files and a fake API (`src/lib/api/auth.ts`). Everything the user does is saved on the phone. This document lists what the backend needs to provide so the app can switch to a real API. The shapes below match the TypeScript types the app already uses. If the API returns the same fields, the screens don't need to change.

The endpoint paths are suggestions; change them as you like. Only the data shapes matter to the app.

Priority order:

1. Sermons sync (cron job) and sermon endpoints
2. Auth
3. Syncing user progress, so it survives a reinstall or a new phone

---

## 1. Sermons

### 1.1 Sync job (cron)

Sermons come from this YouTube playlist:

- Playlist ID: `PLgoPFqS4_psq0du-ff2pxvCn7Of8rjSJu`
- Link: <https://www.youtube.com/playlist?list=PLgoPFqS4_psq0du-ff2pxvCn7Of8rjSJu>
- About 187 videos at the time of writing, newest first.do my p

The app only has the first 100 bundled in `src/data/sermons.json`. The backend should own the full list.

**Recommended approach:** use the **YouTube Data API v3** with an API key.

- `playlistItems.list?part=contentDetails,snippet&playlistId=…&maxResults=50`, paging with `pageToken`. This gives video IDs, titles, publish dates and thumbnails.
- `videos.list?part=contentDetails&id=<up to 50 ids>` gives `contentDetails.duration` as ISO 8601 (`PT1H2M3S`). Convert it to seconds.
- The daily quota is 10,000 units, and each call costs 1 unit, so syncing 200 videos uses about 10 units. Running the job every 1–6 hours is plenty.

**For each video, the job should:**

- **Upsert by video ID.** Never change a sermon's ID: the app stores watched state and notes against it.
- **Clean the title.**
  - YouTube titles look like `THE SURE MERCIES OF DAVID | WOFBEC 2026 | APOSTLE EMMANUEL IREN`.
  - Split on `|`. The first part is the title, the last part is usually the preacher, and any middle part is usually an event or series.
  - Convert the title from all caps to Title Case. Keep "PH", "WOFBEC" and similar acronyms as they are.
- **Set the series** from the event name ("Faith Conference Abuja") or from "Part N" titles ("Emotional Intelligence for Lasting Love Part 2" gives series "Emotional Intelligence for Lasting Love", part 2). Only treat it as a series if it has 2 or more sermons.
- **Set the topic.** YouTube doesn't provide one. It must be one of `faith`, `prayer`, `purpose`, `family`, `finance`, `purity`. The app guessed topics from words in the title. **Recommended:** let an admin set or override the topic per sermon, and use keyword guessing only as the default. These are the keywords the app used; the first topic that matches wins:

  | Topic     | Title contains                                                                             |
  | --------- | ------------------------------------------------------------------------------------------ |
  | `finance` | GIVING, RICHES, WEALTH, MONEY, BROKE, MAMMON, DILIGENCE, ECONOMY                           |
  | `family`  | FAMILY, LOVE, SPOUSE, CLEAVE                                                               |
  | `prayer`  | PRAY, WATCHM, ALTAR, PETITION                                                              |
  | `purity`  | SEPARATION, FEAR OF GOD, OBEY, SALT                                                        |
  | `purpose` | PURPOSE, PILGRIMS, COMPASS, GENERATION, WORK, SERVICE                                      |
  | `faith`   | FAITH, MIRACLE, SPIRIT, WORD, GRACE, JESUS, HEALING, KINGDOM (and anything else that fits) |

- **Remove videos** that leave the playlist (soft delete, so old notes still have a title to show).
- **Skip** private or deleted videos and Shorts.

### 1.2 Sermon shape

This must match `Sermon` in `src/lib/sermons.ts`:

```json
{
  "id": "a-4A2-g0uk8",
  "title": "The Sure Mercies of David",
  "duration": 2676,
  "preacher": "Apostle Emmanuel Iren",
  "series": "WOFBEC 2026",
  "part": 1,
  "topic": "faith",
  "publishedAt": "2026-11-30T18:00:00Z"
}
```

| Field         | Type     | Notes                                                                                                                     |
| ------------- | -------- | ------------------------------------------------------------------------------------------------------------------------- |
| `id`          | string   | YouTube video ID. The app plays the video and builds the thumbnail from it (`https://i.ytimg.com/vi/<id>/hqdefault.jpg`). |
| `title`       | string   | Cleaned title.                                                                                                            |
| `duration`    | number   | Seconds.                                                                                                                  |
| `preacher`    | string?  |                                                                                                                           |
| `series`      | string?  | Only for series of 2 or more sermons.                                                                                     |
| `part`        | number?  | Order within a series.                                                                                                    |
| `topic`       | string?  | One of the six topic IDs above.                                                                                           |
| `publishedAt` | ISO date | **New.** The app doesn't use it yet, but the "New" chip in Figma 4.1 needs it.                                            |

### 1.3 Endpoints

| Method | Path             | Returns                                                                                                                                                                                                        |
| ------ | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/sermons`       | `{ playlistId, sermons: Sermon[] }`, newest first. This is the same shape as `sermons.json`. Support `ETag`/`If-None-Match` so the app can cache the list.                                                     |
| GET    | `/sermons/today` | `Sermon`. **Optional.** The app currently picks today's sermon itself (one per day, cycling through the list; see `todaysSermon()` in `src/lib/sermons.ts`). If the church wants to choose it, return it here. |

Search, topics and series can stay on the client while the list is a few hundred items.

---

## 2. Auth

The app's fake API in `src/lib/api/auth.ts` defines what the screens expect. Each function should become a real request.

**User shape** (`src/stores/auth.ts`):

```json
{
  "id": "u_123",
  "name": "Treasure Odetokun",
  "email": "user@example.com",
  "emailVerified": false,
  "joinedAt": "2026-11-02T10:00:00Z",
  "campus": "CCI Lekki"
}
```

| Function in app                 | Suggested endpoint           | Notes                                                                                                         |
| ------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `signUp(name, email, password)` | POST `/auth/sign-up`         | Returns the user and tokens. Error message when the email exists: `Email already in use`.                     |
| `signIn(email, password)`       | POST `/auth/sign-in`         | Error message on failure: `Wrong email or password`.                                                          |
| `sendResetLink(email)`          | POST `/auth/forgot-password` | Always succeeds, so it doesn't reveal which emails exist.                                                     |
| `resetPassword(password)`       | POST `/auth/reset-password`  | Needs the token from the email link. The app opens it as a deep link; the link format still needs agreeing.   |
| (verify email)                  | POST `/auth/verify-email`    | Email verification doesn't block using the app (Figma 1.12).                                                  |
| `updateProfile(changes)`        | PATCH `/me`                  | `name`, `email`, `campus`. Changing the email sets `emailVerified: false` and sends a new verification email. |
| `changePassword(current, next)` | POST `/me/password`          | Checks the current password first.                                                                            |
| `deleteAccount(password)`       | DELETE `/me`                 | Permanently deletes the account and all data stored for the user.                                             |

Planned sign-in options: Google and Apple (Figma 1.6). Error messages are shown to the user as they are, so please return plain, friendly text in `message`.

**Tokens:** the app will store them in secure storage. Short-lived access tokens with a refresh token are expected.

---

## 3. User data to sync

Today all of this lives only on the phone (Zustand stores persisted to AsyncStorage). Syncing it means a user keeps their streak, notes and highlights after a reinstall or on a new phone. Times are ISO strings; days are local calendar days as `"YYYY-MM-DD"`.

| Data                       | App store     | Shape                                                                                                                                                                       |
| -------------------------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Daily plan & reminder time | `preferences` | `{ tracks: ("bible"\|"prayer"\|"sermons")[], quietTime: "morning"\|"afternoon"\|"evening" }`                                                                                |
| What was done each day     | `progress`    | `done: { "2026-12-10": ["bible","prayer"] }`, `graceUsed: ["2026-12-10"]`                                                                                                   |
| Bible reading              | `bible`       | `read: { "genesis": [1,2,3] }`, `current: { book, chapter }`, `recent: { book, chapter, at }[]`                                                                             |
| Highlights & bookmarks     | `bible`       | `highlights: { book, chapter, verse, color, at }[]` (color is one of `tint-prayer`, `tint-green`, `tint-bible`, `tint-sermon`); `bookmarks: { book, chapter, verse, at }[]` |
| Prayer                     | `prayer`      | `settings: { minutes, splitRounds, gentleBell, keepScreenOn }`, `points: { id, text, verses: { ref, suggested }[] }[]`, `sessions: { date, minutes, points, note }[]`       |
| Sermons                    | `sermons`     | `watched: { [sermonId]: at }`, `notes: { [sermonId]: { stoodOut, verses[], action, updatedAt } }`, `positions: { [sermonId]: seconds }`                                     |
| Settings                   | `settings`    | `theme`, `avatar`, `notifications: { dailyReminder, streakAlerts, circleActivity }`                                                                                         |
| Milestones seen            | `milestones`  | `shown: (7\|30\|100)[]`                                                                                                                                                     |

Book IDs are the standard USFM codes, the same ones YouVersion uses: `GEN`, `1SA`, `SNG`, `JHN`. A verse is stored as `{ book: "JHN", chapter: 3, verse: 16 }`, which is `JHN.3.16` in YouVersion. The list is in `src/data/bible-books.ts`.

**Suggested approach:**

- Start simple: `GET /me/state` returns everything above, and `PUT /me/state/<section>` saves one section.
- Resolve conflicts with "latest `updatedAt` wins" per section.
- Later, make `done`, `highlights` and `notes` merge per item instead of replacing the whole section, so two phones don't overwrite each other.

**Streaks:** the app works out streaks itself from `done` + `graceUsed` (2 grace days per month; see `src/lib/progress.ts`). If the backend needs streaks too (for leaderboards or circles), use the same rules, or make the backend the single source of truth and have the app read the result.

---

## 4. Later features (not built in the app yet)

Figma already has these screens, so they will need endpoints:

- **Circles & challenges** (Figma section 6–7): circles, members and roles, invite codes, challenges, partner check-ins, and the testimony wall.
- **Notifications inbox** (12.1).
- **Push notifications:** streak alerts and circle activity. The daily reminder is a local notification on the phone, so it doesn't need the server.
- **Reading plans** (3.12–3.13) and the verse of the day.

---

## Notes

- Bible text is bundled in the app: the public-domain KJV, one file per book in `src/data/kjv/`. The backend doesn't need to serve it unless other translations are added.
- The scripts used to build the bundled `sermons.json` are a reference for the title-cleaning rules. They aren't in the repo; ask the app team if you want them.

---

## Personal word of the day (planned)

Today the verse of the day (Today card and Figma 2.12) comes from a local list, `src/data/verses.json`, picked by day of the year in `src/lib/verse-of-the-day.ts`. Everyone sees the same verse.

Later the backend should pick a personal verse for each user every day, based on what they have been reading, praying about and watching (sermons), and say in one line why it was chosen.

`GET /me/word-of-the-day` (signed in), optional `?date=YYYY-MM-DD` (the user's local date; defaults to today in their time zone):

```json
{
  "date": "2026-12-09",
  "ref": "Philippians 4:13",
  "book": "PHP",
  "chapter": 4,
  "verse": 13,
  "verseEnd": null,
  "text": "I can do all things through Christ which strengtheneth me.",
  "translation": "KJV",
  "thought": "Paul wrote this from prison, not from a mountaintop. …",
  "reason": "You've been praying about your new job this week."
}
```

- `book` is a USFM code (`PHP`, `JHN`, `1TH`…), the same codes the app uses for the Bible reader. `verseEnd` is set for ranges like Lamentations 3:22-23.
- `thought` is the short reflection shown under the verse ("Today's thought"). `reason` is new: a one-line, friendly explanation of why this verse was picked.
- The same verse must come back all day (cache per user per date), so the Today card and the full screen agree.
- If there is not enough history yet, fall back to the shared daily list and return `reason: null`.

---

## Circles: data shapes the app uses today

Circles (Figma 6–7) now run on fake data: `src/data/circles.json`, loaded into the persisted store `lamba-circles` (`src/stores/circles.ts`). Types and helpers are in `src/lib/circles.ts`. When the backend exists, these are the shapes the screens expect. The signed-in user is always the member with `id: "me"`; the server can send the real user id and the app can map it.

```ts
Circle {
  id: string
  name: string
  type: "family" | "group" | "partner" | "church"
  inviteCode: string            // "LAMBA-7Q2K": "LAMBA-" + 4 of A–Z/2–9 (no 0/O/1/I/L)
  inviteExpiresOn: "YYYY-MM-DD" // codes last 7 days
  maxMembers: number            // 12, or 2 for partner circles
  standInGapPerWeek: number     // how many times you can cover someone each week (1)
  challenge: { id, label, rule, minutes?, startedOn: "YYYY-MM-DD", totalDays } | null
  members: { id, name, color, role: "doer" | "supporter", badge?: "owner" | "admin", doneToday, detail }[]
  testimonies: { id, memberId, date (ISO), answered, text, amens }[]
  church?: { organisation, reach, dates, prayedToday, joined, minutesPrayed, focus, verses: string[] }  // church-wide: totals only, no board
  partner?: { partnerId, streak, focus, todayTracks: string[], requests: { id, title, text, prayedCount, answered }[], stoodInGap?: { note } }
  notify: { finishes, nudges, evening }  // per-user notification switches for this circle
}
```

Kept only on the phone today (per user): `nudges` and `gaps` as `{ circleId, memberId, day }[]` (max 1 nudge a day per person; stand-ins counted per Monday–Sunday week), `amens: "circleId:testimonyId"[]`, `gapThanked: circleId[]`.

Notes for the API:

- **Your own tick** on a board is not stored in the circle: the app reads it from `progress.done` (prayer challenges use the `prayer` track, reading challenges use `bible`). The server would need each member's daily done state to build boards.
- **Church-wide circles** need only totals (`prayedToday`, `joined`, `minutesPrayed`), never other members' ticks.
- **Endpoints the screens map to:** `GET /circles` (list), `GET /circles/:id`, `POST /circles` (create, returns `inviteCode`), `GET /invites/:code` (look up before joining: 404 → "code didn't work", full → "circle is full"), `POST /invites/:code/accept { role }`, `PATCH /circles/:id` (name, challenge), `PATCH /circles/:id/members/:memberId { role }`, `DELETE /circles/:id/members/:memberId` (remove, or leave when it's you), `DELETE /circles/:id` (owner only), `POST /circles/:id/nudges { memberId }`, `POST /circles/:id/gaps { memberId }`, `POST /circles/:id/testimonies`, `POST /circles/:id/testimonies/:tid/amen` (toggle), `POST /circles/:id/requests/:rid/prayed`.

---

## Push notifications (planned)

Today Lamba only uses **local** notifications, scheduled on the phone (`src/lib/notifications.ts`): the daily reminder and the "streak ends tonight" alert. Milestone badges and answered prayers are added straight to the in-app inbox (`useInbox().addItem`). Everything below needs the backend and is **not built yet**.

**Needs a development build.** Push does not work in Expo Go on Android (SDK 53+), and the Expo push token needs an EAS `projectId` (`extra.eas.projectId` in app config, set by `eas init`). The stub `registerForPushNotifications()` in `src/lib/notifications.ts` describes the steps.

### Registering the token

After sign-in (and whenever the app starts, since tokens can change), once notification permission is granted:

```
POST /me/push-token
{ "token": "ExponentPushToken[xxxxxxxx]", "platform": "ios" | "android" }
→ 204
```

- One user can have several tokens (several phones). Store them per device; replace on change.
- On sign-out the app calls `DELETE /me/push-token { token }` so the phone stops getting that user's pushes.
- Drop tokens the Expo push service reports as `DeviceNotRegistered`.

### Events the server sends

| Event | Example | `data.url` | Respects |
| --- | --- | --- | --- |
| Nudge | "Bisi nudged you" | `/circles/:id` | Settings › Circle activity, circle `notify.nudges` |
| Stood in the gap | "Tobi stood in the gap for you" | `/circles/:id` | Circle activity |
| Circle invite | "Pastor Seun invited you" | `/circles/join` | always (it's addressed to you) |
| Answered prayer in a circle | "God answered! Healing for Grandma" | `/circles/:id/testimonies` | Circle activity |
| New sermon | "New sermon: The Sure Mercies of David" | `/sermons/:id` | Daily reminder (or a future "New sermons" switch) |

The app's switches (`settings.notifications`: `dailyReminder`, `streakAlerts`, `circleActivity`) and per-circle `notify` live on the phone today: they need to be synced to the server (e.g. `PATCH /me/notification-settings`) so it can skip pushes the user turned off. Streak alerts and the daily reminder stay local.

### Payload

Sent through the Expo push service (`https://exp.host/--/api/v2/push/send`):

```json
{
  "to": "ExponentPushToken[xxxxxxxx]",
  "title": "Bisi nudged you",
  "body": "Family prayer altar · Day 8. Your 30 minutes are waiting.",
  "channelId": "circles",
  "data": {
    "url": "/circles/c1",
    "inboxItem": {
      "id": "srv-123",
      "title": "Bisi nudged you",
      "body": "Family prayer altar · Day 8. Your 30 minutes are waiting.",
      "avatar": { "letter": "B", "color": "bg-track-bible" },
      "href": "/circles/c1"
    }
  }
}
```

- `data.url` is the screen to open on tap. The app already handles it for every notification (`src/hooks/useNotifications.ts`), only in-app paths starting with `/`.
- `data.inboxItem` has the shape of an inbox item (`InboxItem` in `src/stores/inbox.ts`, without `minutesAgo`/`read`; `kind: "invite"` for invites). The server should also return the same items from `GET /me/notifications` so the inbox survives reinstalls; the push copy just lets the app show it immediately.
- `channelId` (Android): `circles` for circle events, `reminders` for sermons. The app creates these channels at start-up.

## App status (force update / maintenance)

The app asks once at start-up whether it may run (Figma 11.20 · Force update, 11.21 · Maintenance). Code: `src/lib/app-status.ts` (`fetchAppStatus` is a stub returning "ok" until this endpoint exists); the root layout shows the blocking screen.

`GET /app-status` (no auth, so it works before sign-in and during maintenance; cache for ~1 minute)

```json
{
  "minVersion": "2.0.0",
  "maintenance": false,
  "message": "Scheduled maintenance until 2:00 AM WAT.",
  "storeUrl": "https://apps.apple.com/app/id0000000000",
  "statusUrl": "https://status.example.com"
}
```

- `minVersion`: oldest app version (app.json `version`) that may still run. Older apps show "Time for an update" with an "Update now" button that opens `storeUrl`. Raise it only for breaking API changes, e.g. when an old app would corrupt streak data.
- `maintenance`: `true` shows "Lamb is getting a trim" on every launch until it is `false` again. "Check again" calls the endpoint again. Maintenance wins over an update.
- `message`: first sentence of the maintenance text (the app adds "Your streak is paused, not lost…"). `null` → a generic line.
- `storeUrl`, `statusUrl` (optional): per platform (the app can send `?platform=ios|android`). Without `statusUrl` the "See status page" link is hidden.
- If the request fails (offline, timeout, 5xx) the app opens normally: a network error must never lock people out. So during maintenance this endpoint must stay up (serve it from a static file/CDN if the API itself is down).
