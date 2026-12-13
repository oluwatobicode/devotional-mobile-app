# Lamba — what the app needs from the backend

The app currently runs on local data: bundled JSON files and a fake API (`src/lib/api/auth.ts`). Everything the user does is saved on the phone. This document lists what the backend needs to provide so the app can switch to a real API. The shapes below match the TypeScript types the app already uses. If the API returns the same fields, the screens don't need to change.

The endpoint paths are suggestions; change them as you like. Only the data shapes matter to the app.

Priority order:

1. Sermons sync (cron job) and sermon endpoints
2. Auth
3. Syncing user progress, so it survives a reinstall or a new phone

---

## What changed in the app (December 2026)

A summary of what was built since this document was first written, and what each change means for the backend. Details are in the sections below.

| Change in the app                                                                                                                                                                                             | What the backend needs                                                                                                                  |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| **Book IDs are now USFM codes** (`GEN`, `JHN`, `1CO`…) everywhere: URLs, saved reading, highlights, bookmarks. Old saved data is converted on the phone.                                                      | Store and return USFM codes only. See section 3.                                                                                        |
| **Sermons play inside the app** with the official YouTube embed. "Open in YouTube" is now a small link.                                                                                                       | Only sync videos that allow embedding (`status.embeddable`). See 1.1.                                                                   |
| **My prayers**: add with a suggested verse, answered prayers with testimony, journal, one screen per prayer point.                                                                                            | Prayer points gain `createdAt`, `answeredAt`, `testimony`; sessions gain `pointIds`. See section 3.                                     |
| **Circles** (all of Figma 6–7): create, join with a code, roles, nudge, stand in the gap, partner, testimony wall, settings (no church-wide circles: small, invite-only).                                     | Circle endpoints. See "Circles: data shapes the app uses today".                                                                        |
| **Circle prayer requests**: ask a circle to pray, share a prayer point with a circle, share an answered prayer to the testimony wall, manage your own requests.                                               | Request endpoints + push events. See "Circle prayer requests".                                                                          |
| **No church-wide circles** (decision, Dec 2026): circles are small and invite-only; joining is by code only. Saved church circles are removed on the phone (circles data version 3; reading plans version 2). | Don't build public circle listing or church totals. Enforce the size limits in "Invites".                                               |
| **New challenge** `proverbs-31` (Proverbs in a month), so the Challenges screen has 6.                                                                                                                        | Include it in the challenge list. See "Challenges".                                                                                     |
| **Who gets credit for praying** is now defined.                                                                                                                                                               | Enforce the rules in "Counting rules" on the server.                                                                                    |
| **Notifications**: tapping one opens the right screen; local streak-at-risk alert at 8 pm; badges and answered prayers appear in the inbox.                                                                   | Push for everything involving other people. See "Push notifications".                                                                   |
| **Notifications inbox** (Figma 12.1–12.3).                                                                                                                                                                    | `GET /me/inbox` with the same item shape. See section 3.                                                                                |
| **Verse of the day** screen (2.12).                                                                                                                                                                           | Later: personal word of the day. See that section.                                                                                      |
| **Reading plans and Downloads** (3.12–3.14).                                                                                                                                                                  | Plans list + per-user progress. See section 3.                                                                                          |
| **Monthly recap, Year in review, Dress up Lamb** (8.5–8.17).                                                                                                                                                  | Recap numbers can be computed on the phone today; the server can take over later. Wardrobe choice syncs with the rest of the user data. |
| **States**: Day 1, offline, loading, sync toast, force update, maintenance.                                                                                                                                   | `GET /app-status`. See "App status".                                                                                                    |
| **Home-screen widgets** (9.1–9.5, `expo-widgets`).                                                                                                                                                            | Nothing: widgets read data the app saves on the phone.                                                                                  |
| **App identity**: name "Lamba", bundle ID / package `com.treasure.lamba`, scheme `lambapp://`.                                                                                                                | Use these for push credentials, deep links and store links.                                                                             |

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

**Embedding:** the app plays sermons inside the app with YouTube's embed player. A video whose owner turned off "Allow embedding" fails there (the app then offers YouTube or the notes). Request `status` in `videos.list` and skip, or flag, videos where `status.embeddable` is `false`. Ask the church to keep embedding on.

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

| Data                       | App store     | Shape                                                                                                                                                                                                                                                     |
| -------------------------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Daily plan & reminder time | `preferences` | `{ tracks: ("bible"\|"prayer"\|"sermons")[], quietTime: "morning"\|"afternoon"\|"evening" }`                                                                                                                                                              |
| What was done each day     | `progress`    | `done: { "2026-12-10": ["bible","prayer"] }`, `graceUsed: ["2026-12-10"]`                                                                                                                                                                                 |
| Bible reading              | `bible`       | `read: { "GEN": [1,2,3] }`, `current: { book, chapter }`, `recent: { book, chapter, at }[]`                                                                                                                                                               |
| Highlights & bookmarks     | `bible`       | `highlights: { book, chapter, verse, color, at }[]` (color is one of `tint-prayer`, `tint-green`, `tint-bible`, `tint-sermon`); `bookmarks: { book, chapter, verse, at }[]`                                                                               |
| Prayer                     | `prayer`      | `settings: { minutes, splitRounds, gentleBell, keepScreenOn }`, `points: { id, text, verses: { ref, suggested }[], createdAt?, answeredAt?, testimony? }[]` (no `answeredAt` = still active), `sessions: { date, minutes, points, note, pointIds? }[]`    |
| Sermons                    | `sermons`     | `watched: { [sermonId]: at }`, `notes: { [sermonId]: { stoodOut, verses[], action, updatedAt } }`, `positions: { [sermonId]: seconds }`                                                                                                                   |
| Settings                   | `settings`    | `theme`, `avatar`, `notifications: { dailyReminder, streakAlerts, circleActivity }`                                                                                                                                                                       |
| Milestones seen            | `milestones`  | `shown: (7\|30\|100)[]`, `askedNotifications: boolean`, `offeredWidget?: boolean`                                                                                                                                                                         |
| Reading plans              | `plans`       | `activeId: string \| null`, `started: { [planId]: { startedAt, done: number[] } }` (days ticked; a day also counts as done when all its chapters are in `bible.read`)                                                                                     |
| Inbox                      | `inbox`       | `readIds: string[]`, `dismissedIds: string[]`, `local: { id, title, body, href, icon?, avatar?: { letter, color }, createdAt }[]` (items made on the phone, e.g. badges; `createdAt` in ms). Server items: same fields plus `kind?: "invite"` and `read`. |
| Dress up Lamb              | `wardrobe`    | `wearing: string[]` (at most one item each for head, face and neck)                                                                                                                                                                                       |
| Circles                    | `circles`     | See "Circles: data shapes the app uses today". Circle data belongs on the server, not in the per-user state sync.                                                                                                                                         |

Book IDs are the standard USFM codes, the same ones YouVersion uses: `GEN`, `1SA`, `SNG`, `JHN`. A verse is stored as `{ book: "JHN", chapter: 3, verse: 16 }`, which is `JHN.3.16` in YouVersion. The list is in `src/data/bible-books.ts`.

**Suggested approach:**

- Start simple: `GET /me/state` returns everything above, and `PUT /me/state/<section>` saves one section.
- Resolve conflicts with "latest `updatedAt` wins" per section.
- Later, make `done`, `highlights` and `notes` merge per item instead of replacing the whole section, so two phones don't overwrite each other.

**Streaks:** the app works out streaks itself from `done` + `graceUsed` (2 grace days per month; see `src/lib/progress.ts`). If the backend needs streaks too (for leaderboards or circles), use the same rules, or make the backend the single source of truth and have the app read the result.

---

## 4. Counting rules (who gets credit)

These are the rules the app follows today, written so the server can enforce the same ones. **A prayer only ever counts for the person who prayed.**

**When you finish a prayer session** (tap "Amen — mark as done" on the prayer timer):

1. **You:** Prayer is ticked for today. That feeds your streak, your Today screen, your plan, the widgets and your recap. The session (minutes, points prayed, "God said" note) goes to _your_ journal and is private.
2. **Your circles:** in every circle whose challenge is a prayer challenge, your row shows "Done", and the "3 of 5 done" count includes you. One session counts for all your prayer circles at once; you don't pray separately per circle. Reading challenges look at your Bible tick instead.
3. **Nobody else:** finishing your own prayer never marks another member done, and never adds to their streak.
4. **Privacy:** circles see only your tick (done / not yet). They never see your prayer points, your journal or your notes, unless you share a point as a circle prayer request.

**Stand in the gap** (praying for a member who hasn't prayed today):

- It covers _that member_ for today: their row shows done and the circle's shared streak survives. It doesn't change their personal streak.
- It is limited (`standInGapPerWeek`, 1 by default) per person per circle per week.
- The prayer you pray while standing in the gap also counts as _your_ prayer for today, because you did pray.
- **Server rule:** only record the cover when the gap prayer session is actually finished. (Today the app marks the cover when the button is tapped, before the session; see the note below.)

**"I prayed for this" on a circle prayer request:** adds 1 to that request's `prayedCount`, at most once per member per request per day. It doesn't tick your Prayer for the day; only a prayer session does.

**Known gaps in the app today:**

- Stand in the gap marks the member covered as soon as you tap it, even if you then close the prayer timer without finishing.
- Other members' ticks are demo data until circles come from the server.

---

## 5. Not built yet

- **Real multi-user circles:** everything in Circles currently lives on one phone.
- **Push notifications:** designed (see below), not wired.
- **YouVersion translations** through the backend (the bundled KJV stays as the offline fallback).
- **Sync** of all the user data in section 3.
- **Personal word of the day** from the server.
- **Later:** an admin dashboard for church-run challenges (create a big challenge, invite people by email). Not planned for launch; circles are small and invite-only.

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
  type: "family" | "group" | "partner"   // small, invite-only circles (no church-wide circles)
  inviteCode: string            // "LAMBA-7Q2K": "LAMBA-" + 4 of A–Z/2–9 (no 0/O/1/I/L)
  inviteExpiresOn: "YYYY-MM-DD" // codes last 7 days
  maxMembers: number            // 12, or 2 for partner circles
  standInGapPerWeek: number     // how many times you can cover someone each week (1)
  challenge: { id, label, rule, minutes?, startedOn: "YYYY-MM-DD", totalDays } | null
  members: { id, name, color, role: "doer" | "supporter", badge?: "owner" | "admin", doneToday, detail }[]
  testimonies: { id, memberId, date (ISO), answered, text, amens, pointId? }[]
  requests: CircleRequest[]     // see "Circle prayer requests" below
  partner?: { partnerId, streak, focus, todayTracks: string[], stoodInGap?: { note } }
  notify: { finishes, nudges, evening }  // per-user notification switches for this circle
}
```

Kept only on the phone today (per user): `nudges` and `gaps` as `{ circleId, memberId, day }[]` (max 1 nudge a day per person; stand-ins counted per Monday–Sunday week), `amens: "circleId:testimonyId"[]`, `gapThanked: circleId[]`.

Notes for the API:

- **Your own tick** on a board is not stored in the circle: the app reads it from `progress.done` (prayer challenges use the `prayer` track, reading challenges use `bible`). The server would need each member's daily done state to build boards.
- **No church-wide circles.** Store version 3 removed the `"church"` type: the app's `migrate` drops any saved church circle (and nudges, gaps, Amens pointing at it) and keeps everything else. The reading plan once linked to it is now `prayer-21-readings` (was `cci-prayer-21`, renamed in `lamba-plans` version 2).
- **Endpoints the screens map to:** `GET /circles` (list), `GET /circles/:id`, `POST /circles` (create, returns `inviteCode`), `GET /invites/:code` (look up before joining: 404 → "code didn't work", full → "circle is full"), `POST /invites/:code/accept { role }`, `PATCH /circles/:id` (name, challenge), `PATCH /circles/:id/members/:memberId { role }`, `DELETE /circles/:id/members/:memberId` (remove, or leave when it's you), `DELETE /circles/:id` (owner only), `POST /circles/:id/nudges { memberId }`, `POST /circles/:id/gaps { memberId }`, `POST /circles/:id/testimonies`, `POST /circles/:id/testimonies/:tid/amen` (toggle). Prayer requests: see below.

### Challenges

The app ships this list in `src/data/circles.json` (`challenges`). A circle runs at most one challenge at a time. `kind` decides which daily tick counts: `prayer` uses the Prayer tick, `reading` uses the Bible tick. The server can serve the same list from `GET /challenges` later.

| id            | Title               | kind    | days | Rule                       |
| ------------- | ------------------- | ------- | ---- | -------------------------- |
| `prayer-21`   | 21 Days of Prayer   | prayer  | 21   | Pray 30 min daily          |
| `gospels-30`  | Gospels in 30 days  | reading | 30   | Read 3 chapters daily      |
| `psalms-7`    | 7 days of Psalms    | reading | 7    | Read 1 psalm daily         |
| `fasting-7`   | Fasting & prayer    | prayer  | 7    | Fast and pray 30 min daily |
| `bible-year`  | Bible in a year     | reading | 365  | Read 4 chapters daily      |
| `thanks-40`   | 40 days of thanks   | prayer  | 40   | Write 1 thank-you daily    |
| `proverbs-31` | Proverbs in a month | reading | 31   | Read 1 chapter daily       |

### Invites (small, invite-only circles)

- Every circle has an invite code like `LAMBA-7Q2K`. Codes are the only way in: there is no public list or search of circles.
- Size limit: 12 members for family and friends/cell-group circles, 2 for prayer partners. A full circle rejects new members (Figma 11.13); an unknown or expired code shows 11.12.
- Owners and admins can share the code or ask for a new one (the old code stops working).
- Later, an admin dashboard may create larger challenges and invite people by email. Not for launch.

### Circle prayer requests

Any member of a circle can ask the circle to pray. Until store version 2 these lived in `partner.requests` and only partner circles had them; the app's `migrate` moves old saved ones to `circle.requests`.

```ts
CircleRequest {
  id: string
  memberId: string        // who asked ("me" = the signed-in user)
  text: string            // max 200 characters when typed on the board
  createdAt: string       // ISO
  prayedCount: number     // "I prayed for this" taps; each member counts at most once a day per request
  prayedByMe?: "YYYY-MM-DD"  // the day the signed-in user last tapped it (the server can send this per user)
  answeredAt?: string     // ISO; set = answered, shown with an "Answered" badge below waiting ones
  pointId?: string        // the asker's own prayer point it came from (Add prayer point → "Share with a circle")
}
```

Where it shows: the "Prayer requests" section on family/friends boards and partner boards, and the partner's list on the Prayer partner screen. A prayer point's "Shared with" line is worked out from the requests that carry its `pointId` (the prayer point itself has no extra field).

Endpoints:

- `GET /circles/:id/requests` → `CircleRequest[]` (newest first; the app sorts waiting before answered).
- `POST /circles/:id/requests { text, pointId? }` → the new `CircleRequest`. Adding a prayer point shared with several circles makes one call per circle.
- `POST /circles/:id/requests/:rid/pray` → `{ prayedCount, prayedByMe }`. Idempotent per member per day (a second tap the same day changes nothing).
- `PATCH /circles/:id/requests/:rid { answeredAt }` → owner only. The "God answered!" screen (5.6) with "Share with <circle>" on also calls `POST /circles/:id/testimonies { answered, text, pointId }` (same `pointId` again updates that testimony) and marks every request with that `pointId` answered. The server could offer `PATCH /me/points/:pointId/requests { answeredAt }` to do all circles in one call.
- `DELETE /circles/:id/requests/:rid` → owner (and circle owner/admin for moderation).

Push events (add to the table below): **new request in your circle** → every other member ("Bisi asked for prayer", `data.url` `/circles/:id`, respects Circle activity and the circle's `notify`); **someone prayed for your request** → the asker ("Mummy prayed for your request", `/circles/:id`, Circle activity; batch to at most one push per request per hour so a big family doesn't flood the phone).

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

| Event                           | Example                                 | `data.url`                 | Respects                                           |
| ------------------------------- | --------------------------------------- | -------------------------- | -------------------------------------------------- |
| Nudge                           | "Bisi nudged you"                       | `/circles/:id`             | Settings › Circle activity, circle `notify.nudges` |
| Stood in the gap                | "Tobi stood in the gap for you"         | `/circles/:id`             | Circle activity                                    |
| Circle invite                   | "Pastor Seun invited you"               | `/circles/join`            | always (it's addressed to you)                     |
| Answered prayer in a circle     | "God answered! Healing for Grandma"     | `/circles/:id/testimonies` | Circle activity                                    |
| New prayer request              | "Bisi asked for prayer"                 | `/circles/:id`             | Circle activity, circle `notify`                   |
| Someone prayed for your request | "Mummy prayed for your request"         | `/circles/:id`             | Circle activity (batched per request)              |
| New sermon                      | "New sermon: The Sure Mercies of David" | `/sermons/:id`             | Daily reminder (or a future "New sermons" switch)  |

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
