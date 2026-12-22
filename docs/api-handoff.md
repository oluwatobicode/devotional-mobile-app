# Lamba API: handoff for the app (Phases 1 to 5)

What the real backend (`lamba-mobile-app-backend`) does today, written for wiring `lamb-app` to it. Everything here was taken from the backend code (controllers, Zod DTOs, sync appliers, `src/common/constants/messages.config.ts`, guards, filters). Where this file and `docs/backend.md` disagree, this file wins.

Covered: health, app status, sermons, email auth, Google / Apple sign-in, `/me`, change password, delete account, and sync of the user's progress (`/sync/push`, `/sync/pull`, section 7). Phase 4: reading plans (`GET /plans`, `GET /plans/mine`), challenges (`GET /challenges`), leaving a plan (`planProgress` delete), push tokens and setup (4.7, 4.7a), the inbox and push sender (4.8), circles, invites and members (4.9), boards, testimonies and requests (4.10), nudges and stand in the gap (4.11), and the 11 PM circle evening push. Phase 5 (the staff panel; its routes are for staff only, not the app): suspended accounts (`ACCOUNT_SUSPENDED`), reports (4.12), staff circle actions and "News from Lamba" campaigns (4.8). Phase 6: Bible translations from YouVersion (4.13) and the personal word of the day (4.14).

---

## 1. Changes the app must make

The app started on a fake API and bundled JSON. These items are the gaps between what the app does and what the API expects. The ticked Phase 2 items are done; their paths (`src/lib/api/auth.ts`) are from before the client moved to `src/api/` and `src/hooks/auth/`.

### Accounts (Phases 1 and 2)

- [x] **Add an API client that unwraps envelopes.** A success is `{ "data": … }`. An error is `{ "error": { "code", "message" } }`. 204 and 304 have no body. Throw an error that carries `status`, `code` and `message`, and keep showing `message` to the user as screens do now (`e.message`). Branch on `code`, not on the HTTP status: several different codes share 401 and 400. Suggested new file: `src/lib/api/client.ts`. Every function in `src/lib/api/auth.ts` becomes a call through it.
- [x] **Store tokens and refresh them one at a time.** `src/stores/auth.ts` holds only `user`. Keep `accessToken` and `refreshToken` in secure storage (`expo-secure-store` is not installed yet). Only one refresh may run at a time: every caller that sees `401 SESSION_EXPIRED` waits on the same refresh promise. **Two refreshes sent with the same refresh token count as a replay, and the server ends the session.** Each refresh token works only once. Save the new pair before you send any more requests.
- [x] **Sign-up and sign-in return tokens.** `signIn` and `signUp` in `src/lib/api/auth.ts` return `{ user, accessToken, refreshToken, expiresIn }`, not just a user. The sign-up flow keeps the user in `useOnboarding().pendingUser` until onboarding finishes (`src/app/(auth)/verify-email.tsx`), so the tokens must be kept from sign-up onwards too. Without them, "Resend" (which needs a token) can't work.
- [x] **Send the phone's time zone** (`timezone`, IANA, e.g. `"Africa/Lagos"`) on sign-up, Google and Apple sign-in. If it's missing, the server uses Africa/Lagos.
- [x] **Send device headers** `X-App-Platform: ios|android` and `X-App-Version: <app.json version>` on every request. Sign-in uses them to label the session.
- [x] **Delete account: remove the typed "DELETE" option.** Files: `src/app/settings/delete-confirm.tsx` and `deleteAccount` in `src/lib/api/auth.ts`. `DELETE /v1/me` now needs one of these:
  - `{ "password": "…" }` if `signInMethods` (from `GET /v1/me`) contains `"password"`. This applies even if Google or Apple is linked too.
  - Otherwise a fresh Google or Apple sign-in: `{ "provider": "google", "idToken": "…" }` or `{ "provider": "apple", "identityToken": "…" }`. The provider token must have been **issued within the last 5 minutes**, so run the native sign-in right before the call and never reuse a stored token.
  - Send `Content-Type: application/json` with the DELETE. After the response, clear tokens locally. Don't call sign-out, because every session is already ended.
  - An empty body is not a `VALIDATION_FAILED` any more: the answer names what this account needs (`CONFIRM_WITH_PASSWORD` or `CONFIRM_WITH_PROVIDER`), so the screen can switch to the right state.
- [x] **PATCH /me email change needs confirmation.** Files: `src/app/settings/profile.tsx` and `updateProfile` in `src/lib/api/auth.ts`. When the email changes, add `currentPassword` (password accounts) or `provider` with `idToken` / `identityToken` (accounts without a password, fresh within 5 minutes). Name, campus and time zone changes need nothing extra. The response is `{ user }` with `emailVerified: false` when the email changed. `campus: ""` clears the campus.
- [x] **Call `GET /v1/me` for `signInMethods`.** Settings needs it to pick the delete and email-change confirmation, and to hide "Change password" (`src/app/settings/index.tsx`, `src/app/settings/password.tsx`) when there is no `"password"`. If you don't hide it, `POST /me/password` answers `NO_PASSWORD`.
- [x] **Change password.** `changePassword` in `src/lib/api/auth.ts` sends `{ currentPassword, newPassword }` (no user id). This phone stays signed in and every other session ends.
- [x] **Handle the new error codes** (full table in section 5): `SESSION_EXPIRED`, `UNAUTHORIZED`, `ACCOUNT_NOT_FOUND`, `AUTH_UNAVAILABLE`, `MAINTENANCE`, `RATE_LIMITED`, `TOO_MANY_ATTEMPTS`, `WRONG_PASSWORD`, `SAME_PASSWORD`, `WEAK_PASSWORD`, `NO_PASSWORD`, `LINK_INVALID`, `ACCOUNT_EXISTS`, `SOCIAL_*`, `SIGN_IN_METHOD_UNAVAILABLE`, `CONFIRM_WITH_PASSWORD`, `CURRENT_PASSWORD_REQUIRED`, `CONFIRM_WITH_PROVIDER`, `PROVIDER_NOT_LINKED`, `REAUTH_FAILED`, `SERMON_NOT_FOUND`, `VALIDATION_FAILED`, `PAYLOAD_TOO_LARGE`.
  - `SOCIAL_EMAIL_UNVERIFIED` (400) is now returned on Google / Apple sign-in when the provider hasn't verified the email and **no Lamba account exists yet**: no account is created. Show the message and offer email sign-up.
  - `ACCOUNT_EXISTS` has new wording: it no longer tells users to "link Google in Settings" (section 4.4).
  - **Never sign the user out on a 503.** Any route can return `MAINTENANCE` (show the maintenance screen), and authenticated routes can return `AUTH_UNAVAILABLE` (say "try again").
  - `WRONG_PASSWORD` is a 400, so it must not trigger sign-out.
- [x] **Handle email links** `lambapp://verify-email?token=…` and `lambapp://reset-password?token=…` (section 6). Today `src/app/(auth)/verify-email.tsx` is the post-sign-up "check your inbox" screen. `src/app/(auth)/reset-password.tsx` never reads a token, and "Open email app" in `src/app/(auth)/check-email.tsx` just pushes `/reset-password`. Both screens sit in `(auth)`, which `Stack.Protected` in `src/app/_layout.tsx` hides while signed in. Most users who tap "Confirm my email" are signed in.
- [x] **Wire "Resend"** in `src/app/(auth)/verify-email.tsx` (it shows a stub alert today) to `POST /v1/auth/verify-email/resend`.
- [x] **Google and Apple buttons.** Replace `comingSoon` in `src/app/(auth)/sign-in.tsx` and `src/app/(auth)/create-account.tsx` with `POST /v1/auth/google` and `POST /v1/auth/apple`. No native sign-in library is installed yet.
- [x] **Sign out** (`src/app/settings/index.tsx`): call `POST /v1/auth/sign-out`, then clear tokens whatever the result.
- [x] **App status.** In `src/lib/app-status.ts`, `fetchAppStatus` should call `GET /v1/app-status?platform=<Platform.OS>` and read `data`. A `503 MAINTENANCE` from any other call should also switch `useAppStatus` to maintenance.
- [x] **Sermons.** `src/lib/sermons.ts` should load `GET /v1/sermons` (with an ETag, section 2) instead of `@/data/sermons.json`. Add `publishedAt: string` to the `Sermon` type. `GET /v1/sermons/today?date=YYYY-MM-DD` (the phone's local day) can replace `todaysSermon()`. It uses the same daily cycle unless staff picked a sermon. Sync needs this too: `sermonProgress` and `sermonNote` for a sermon id the server doesn't have are refused with `UNKNOWN_SERMON`.

### Suspended accounts (Phase 5, block 5.4)

- [x] **Handle `403 ACCOUNT_SUSPENDED`** (section 5) from sign-in (email, Google, Apple) and from refresh: Lamba staff suspended the account. Clear tokens, go to the sign-in screen and show the message there (not a toast); **don't** refresh or retry, and don't offer "Forgot password" as the fix. Right after a suspension, ordinary requests answer `401 SESSION_EXPIRED` (every session was ended), so the app refreshes as usual and the refresh then says `ACCOUNT_SUSPENDED` (section 3).

### Sync (Phase 3)

Section 7 has the rules; these are the code changes.

- [x] **Remove the sample data before sync ships.** `seed()` in `src/stores/progress.ts` (12 fully done days), `src/stores/bible.ts` (chapters read, a position, a highlight), `src/stores/plans.ts` (`gospels-30` 11 days in) and the demo points `p1` / `p2` in `src/stores/prayer.ts` would be uploaded as the user's real history on first sign-in, and would make "has local history" (7.8) always true. `clearLocalData()` in `src/stores/settings.ts` resets to these seeds too. See Open questions.
- [x] **Add an outbox and the sync loop.** Suggested new files: `src/api/sync.ts` (push, pull, single-flight, backoff) and `src/stores/outbox.ts` (persisted list of pending changes plus the pull cursor `rev`, kept as a string). Every store action that changes synced data also adds a change to the outbox (table of actions in 7.10). Use `useSync` in `src/stores/sync.ts` for status: `finishSync(applied)` already shows the "Synced N offline activities" toast.
- [x] **Apply pulled changes to the stores,** including deletes (`op: "delete"`), and skip a pulled row while the outbox still holds an unsent change for the same row (7.9).
- [x] **Show the server's streak.** The push answer's `streak` (`current`, `todayFull`, `graceDaysLeft`) is the truth after a push. Today (`src/app/(tabs)/index.tsx`) works its number out locally with `streakLength` from `src/lib/progress.ts`; correct it with the server's.
- [x] **`src/stores/prayer.ts`: points.** Add `updatedAt` to `PrayerPoint` and stamp it in `addPoint`, `markAnswered`, `reopenPoint`, `removeVerse`. `removePoint` must queue `{ op: "delete", data: { id, updatedAt } }` (the point is gone locally, so the outbox carries the delete).
- [x] **`src/stores/prayer.ts`: sessions.** Add `id` (a UUID), `startedAt` (optional) and `finishedAt` to `PrayerSession`. Set `finishedAt` to the moment "Amen" is tapped (`amen()` in `src/app/prayer/session.tsx`). Push the session **before** anything else that day for prayer; the session is what ticks Prayer (7.6).
- [x] **`src/stores/bible.ts`.** `current` needs an `updatedAt` (set in `open`). `setHighlight(v, null)` and `toggleBookmark` (removing) must queue a delete with `at` = now. `markRead` can send `lastReadAt` = now. Don't queue `chapterRead` until the "undo" toast in `src/app/bible/[book]/[chapter].tsx` has gone: a chapter once pushed can't be unread (7.7).
- [x] **`src/stores/sermons.ts`.** `positions` has no times: keep an `updatedAt` per sermon (set in `savePosition` and `markWatched`) for `sermonProgress`. `savePosition` runs every 5 seconds of playback, so the outbox must keep only the newest change per sermon. `SermonNote` already has `updatedAt`; add the `sermonId` when sending.
- [x] **`src/stores/plans.ts`.** Add `updatedAt` to each plan's progress and stamp it in `start`, `toggleDay`, `restart`. Send `active` from `activeId`: when the active plan changes, queue both plans (old `active: false`, new `active: true`). `leave` will send a `planProgress` delete once Phase 4 adds it (Open question 10).
- [x] **One `updatedAt` for preferences.** `preferences` gathers `src/stores/preferences.ts` (`tracks`, `quietTime`), `src/stores/settings.ts` (`theme`, `avatar`, `notifications`), `src/stores/wardrobe.ts` (`wearing`), `settings` in `src/stores/prayer.ts` (`prayerSettings`) and `askedNotifications` / `offeredWidget` in `src/stores/milestones.ts`. Keep one `updatedAt` that any of these setters moves, and send every field each time (7.5, `preferences`).
- [x] **Milestones.** `markShown` in `src/stores/milestones.ts` queues a `milestone` change (`seenAt` optional).
- [x] **Progress.** `markDone` in `src/stores/progress.ts` queues a `dayTrack` for `bible` and `sermons` (not for `prayer`, outside the first upload). `spendGraceDay` queues a `graceDay`. `toggleDone` un-ticks don't sync (7.7).
- [x] **Inbox: don't sync yet.** Superseded in Phase 4 (block 4.3): see "Inbox and push" below.
- [x] **First sign-in upload** with `X-Sync-Import: initial` and a persisted `migratedLocalData` flag (7.8). Suggested home: next to the sign-in success path in `src/hooks/auth/useSignIn.ts` and `src/hooks/auth/useSocialSignIn.ts`, run once per account on this phone.
- [x] **Text limits.** The app has no `maxLength` on prayer points, testimonies, session notes or sermon notes. The server refuses longer text (`VALIDATION_FAILED`, "Please keep it under N characters."): prayer point 2000, testimony 5000, session note 5000, sermon note `stoodOut` / `action` 5000, each sermon note verse 100 (at most 30), at most 20 verses on a point.
- [x] **Keep the time zone current.** The server's "today" (date window, `streak.today`) uses the account's `timezone`, which the app sends only on sign-up, sign-in and profile save (`TIME_ZONE` in `src/lib/dates.ts`). When `TIME_ZONE` changes, send `PATCH /v1/me { "timezone": … }`.
- [x] **Sign-out and account deletion.** Before signing out, try one push so unsent changes aren't lost. After sign-out or deletion (`finishAccountDeletion()` in `src/lib/account.ts`), clear the outbox, the cursor and `migratedLocalData`.
- [x] **Handle the sync error codes** (section 5 and 7.4): `DATE_IN_FUTURE`, `DATE_TOO_OLD`, `GRACE_DAY_LIMIT`, `PRAYER_NEEDS_SESSION`, `UNKNOWN_CHANGE_TYPE`, `ID_TAKEN`, `UNKNOWN_SERMON`, `UNKNOWN_PLAN`, `UNKNOWN_INBOX_ITEM`, `CLOCK_AHEAD`, `KEY_UNAVAILABLE`, `IMPORT_ALREADY_DONE`, `IMPORT_WINDOW_CLOSED`.
- [x] **Run the shared streak cases** against `src/lib/progress.ts` (7.11).

### Plans and challenges (Phase 4)

Section 4.6 has the endpoints; these are the code changes.

- [x] **Reading plans from the server.** `src/lib/plans.ts` loads `GET /v1/plans` (with an ETag, section 2) instead of `@/data/reading-plans.json`, caches the answer, and keeps the bundled file only as the first-launch offline fallback. `PLANS` and `getPlan` read the cached list. The shape is the app's `ReadingPlan`, unchanged.
- [x] **Keep plans the user is on.** A plan staff hide is left out of `GET /v1/plans`, but progress on it still syncs. When signed in, also load `GET /v1/plans/mine` (section 4.6: every plan the user is on, hidden ones included) after a pull brings `planProgress` for a plan that isn't in the cached list (a fresh install), and keep those plans in the cache so a hidden plan stays readable for people already on it.
- [x] **Challenges from the server.** `CHALLENGES` in `src/lib/circles.ts` loads `GET /v1/challenges` (with an ETag) instead of `challenges` in `@/data/circles.json`, cached, with the bundled list as the offline fallback. Same shape, same order.
- [x] **`leave` in `src/stores/plans.ts` sends a delete:** queue `{ type: "planProgress", op: "delete", data: { planId, updatedAt: now } }`. If `leave` moved `activeId` to another plan, queue that plan's upsert with `active: true` too (7.5).
- [x] **Apply a pulled `planProgress` delete:** remove `started[planId]`, and if `activeId` was that plan, move it as `leave` does (7.9: skip it while the outbox holds an unsent change for that plan).

### Push tokens and Idempotency-Key (Phase 4, blocks 4.0 and 4.2)

- [x] **Register the push token** (section 4.7; full setup steps in 4.7a). `registerForPushNotifications()` in `src/lib/notifications.ts` is a stub. After sign-in and on every app start, once notification permission is granted (`requestNotificationPermission()`), get the token with `Notifications.getExpoPushTokenAsync({ projectId })` and send `POST /v1/me/push-token { token, platform: Platform.OS }`. Also send it when permission is granted later (the Settings switches in `src/app/settings/` call `requestNotificationPermission()`), and from `Notifications.addPushTokenListener` when the token changes. Needs a development build and `extra.eas.projectId`.
- [x] **Remove it at sign-out.** In the sign-out flow (`src/app/settings/index.tsx`), call `DELETE /v1/me/push-token` (no body: the server removes this session's token) **before** `POST /v1/auth/sign-out`, while the access token still works. Sign-out also removes it on the server as a backstop, so ignore a failure. Account deletion removes every token; send nothing extra.
- [x] **Send `Idempotency-Key` on create actions** (section 2) once circles ship: create circle first (4.4), then nudge, stand in the gap, Amen, "I prayed for this", add request. Make one UUID per user action (e.g. `randomUUID()` from `expo-crypto`, which isn't installed yet; any 8–128 of `A–Z a–z 0–9 _ -` works), store it with the queued action, and **reuse the same key on every retry** of that action. A new tap is a new key.
- [x] **Handle the new codes** (section 5): `REQUEST_IN_PROGRESS` (retry after a moment with the same key), `IDEMPOTENCY_KEY_REUSED` (a bug: a key was reused for a different action; make a new key), `IDEMPOTENCY_KEY_INVALID` (a bug: header missing or malformed).

### Inbox and push (Phase 4, block 4.3)

Section 4.8 has the endpoint; 7.5 the `inboxItem` sync. Every inbox item the app shows now exists on the server with a server id, so read and dismiss sync across phones.

- [x] **Remove the demo items.** Delete `src/data/notifications.json` and `NOTIFICATIONS` from `src/stores/inbox.ts`; `allIds`, `useInboxItems` and `useUnreadCount` use server items only.
- [x] **Keep server items in the store.** Add `items: InboxItem[]` (persisted) holding the server's items (section 4.8 shape: `createdAt` ISO instead of `minutesAgo`; work `minutesAgo` out on the phone as `fromLocal` does). Fill it from `GET /v1/me/inbox` (first launch, pull-to-refresh, "load older" with `nextCursor`) and from pulled `inboxItem` changes (7.5): a pulled item replaces the one with the same `id`; `readAt` / `dismissedAt` set means read / dismissed (replaces `readIds` / `dismissedIds` for that id).
- [x] **Read / dismiss sync.** `markRead`, `dismiss`, `markAllRead`, `clearAll` queue `{ type: "inboxItem", op: "upsert", data: { id, readAt | dismissedAt } }` for each server item (7.10). Only `srv-…` ids: anything else is refused with `UNKNOWN_INBOX_ITEM`.
- [x] **Milestone badges.** `claimMilestone` may keep adding its local item `milestone-<days>` so it shows at once offline, but the server makes the real one when the `milestone` change is pushed: id `srv-milestone-<days>-<userId>`, same title and body as `BADGES`. When a pulled item's id starts with `srv-milestone-<days>-`, drop the local `milestone-<days>` (carry its read state over by queueing an `inboxItem` read for the server id). Never sync the local id.
- [x] **Show a push's item at once.** A push carries `data.inboxItem` (the same shape, section 4.8): add it to `items` on receipt (`addNotificationReceivedListener`) and on tap, then pull. `data.url` is still the screen to open.
- [x] **Android channels.** Pushes use `channelId` `circles` (circle events) or `reminders` (new sermons); both exist in `CHANNELS`.
- [x] **"Circle activity" is off by default** (`notifications.circleActivity: false` on a new account): circle pushes are skipped until the user turns it on (the inbox still gets the items). Make sure the switch is easy to find once circles ship.

### Circle evening summary (Phase 4, block 4.9)

The server sends the evening board push; the app only shows it.

- [x] **Change the switch label to 11 PM.** `circles/[id]/settings.tsx` says "Evening board summary · 9 PM"; make it "Evening board summary · 11 PM". The server sends it in the member's **23:00** hour (their `timezone`): end of day, after the app's own 20:00 "streak ends tonight" alert (Open question 14, decided).
- [x] **When it is not sent** (nothing for the app to do, but don't promise more in the UI): members already done or covered today, supporters, a circle where nobody is done yet today ("0 of N" is never sent), and a circle whose challenge is past its last day (start day + the challenge's days − 1, on the member's own calendar). A circle with no challenge keeps getting it.
- [x] **`evening` is off by default** for every member (4.9 in section 4.8's table): nothing arrives until the member turns it on for that circle (`PATCH /v1/circles/:id/me/notifications { evening: true }`). It also needs "Circle activity" on and a registered push token.
- [x] **It is push only.** No inbox item: the payload is `{ title: "3 of 5 done, your turn", body: "<circle> · There’s still time before midnight.", channelId: "circles", data: { url: "/circles/<id>" } }`, with **no `data.inboxItem`**, so don't expect one on receipt. On tap, open `data.url`.

### Nudges and stand in the gap (Phase 4, block 4.7)

Section 4.11 has the endpoints. Both are server-first: call the route, then store the circle it returns.

- [x] **Read the state from the circle.** Every circle response now has `nudgedToday` (user ids you nudged in it today) and `gaps: { coveredToday, leftThisWeek }`. `useNudgedToday(circleId)` and `useGaps(circle)` read them from the circle; drop the local `nudges` and `gaps` lists. Ids are user ids: map yours to `ME` as for members.
- [x] **`nudge(id, memberId)`** sends `POST /v1/circles/:id/nudges { memberId }` with an `Idempotency-Key` and stores the returned circle. Offline: keep the button disabled (as now).
- [x] **Partner screen nudge** (`circles/[id]/partner.tsx`): also disable it when `partner.doneToday` (the board and member sheet already do): the server refuses a nudge to someone done or covered today (`MEMBER_ALREADY_DONE` / `MEMBER_ALREADY_COVERED`), and to supporters (`MEMBER_NOT_DOER`).
- [x] **Stand in the gap records the cover only after the prayer is finished.** `standInGap(id, memberId)` must not mark the member covered when the button is tapped. Remember `{ circleId, memberId }` as the pending cover and open `/prayer/session` as today. When that session ends with "Amen" (its `finishedAt` is set), push it through sync (`prayerSession`), then send `POST /v1/circles/:id/gaps { memberId, sessionId }` (the session's id) with an `Idempotency-Key`, and store the returned circle. A session that isn't finished, or never sent, covers nobody.
- [x] **Retry order:** `SESSION_NOT_FOUND` means the server hasn't got the session yet: push, then retry with the same key. `SESSION_NOT_TODAY` (the session is from before your midnight), `SESSION_ALREADY_USED`, `MEMBER_ALREADY_COVERED`, `MEMBER_ALREADY_DONE`, `GAP_LIMIT_REACHED`: show the message, drop the pending cover and refresh the circle.
- [x] **"Stood in the gap" banner** (`PartnerChallengeView`, `circles/[id]/gap.tsx`): `partner.stoodInGap` is `{ note: "", date: "YYYY-MM-DD" }` when your partner covered you today or yesterday (your calendar). The server keeps no note: hide the note card when `note` is `""`. Key "thanked" by `circleId + date` (`gapThanked`), not by circle, or the banner never shows again after the first thank-you. `thankPartner` stays local.
- [x] **Copy:** `gap.tsx` says "You missed yesterday, so … prayed for you." A cover is for the member's **today** (it is made while they are "Not yet"), so the push now says "Tobi prayed for you today. Your shared streak is safe." Change the screen's text to match (it may also be yesterday's: "Tobi prayed for you, so your shared streak is safe." works for both).
- [x] **Handle the new codes** (section 5): `NOT_FOR_YOURSELF`, `MEMBER_NOT_DOER`, `MEMBER_ALREADY_DONE`, `MEMBER_ALREADY_COVERED`, `NUDGE_ALREADY_SENT`, `SESSION_NOT_FOUND`, `SESSION_NOT_FINISHED`, `SESSION_NOT_TODAY`, `SESSION_ALREADY_USED`, `GAP_LIMIT_REACHED`.

### Circles (Phase 4, block 4.4)

Section 4.9 has the endpoints. Boards are in (block 4.6), nudges and stand in the gap too (block 4.7, above); testimonies and requests are built (block 4.8, below) (invites and members are below, block 4.5).

- [x] **Load circles from the server.** `GET /v1/circles` fills `circles` in `src/stores/circles.ts` (and `GET /v1/circles/:id` refreshes one). Map the member whose `id` is your `AppUser.id` to `ME`. The local `nudges` and `gaps` go (block 4.7), `amens` too (4.8); `gapThanked` stays local.
- [x] **Create on the server.** `createCircle` sends `POST /v1/circles { name, type, challenge }` with an `Idempotency-Key` (one per tap, reused on retry) and stores the `Circle` it returns, instead of making `c-<time>` locally. It becomes async: the `circles/new/challenge.tsx` screen navigates with the server's `id`.
- [x] **Rename / change the challenge:** `renameCircle` and `setChallenge` send `PATCH /v1/circles/:id` and store the returned circle. Show them only when `canManage`.
- [x] **Delete:** `deleteCircle` sends `DELETE /v1/circles/:id` (only when `isOwner`), then drops it locally.
- [x] **Per-circle switches:** `setNotify(id, key, value)` sends `PATCH /v1/circles/:id/me/notifications { [key]: value }` and stores the returned `notify`.
- [x] **Boards (block 4.6):** read `doneToday` / `detail` for other members and `partner.streak` / `todayTracks` from the server (section 4.9) instead of the sample data; refetch `GET /v1/circles/:id` on focus and after your own push. Drop the seed `partner` and member `detail` values. Hide the partner focus card (`focus` is `""`).
- [x] **Empty states for what isn't served yet** (4.9): `partner: null` for family / group circles, empty `testimonies` / `requests` in the circle list (one circle's response has them, section 4.10). `inviteCode: null` means the code expired: hide sharing, and offer "New code" to owners and admins.
- [x] **Minutes are kept:** send the stepper's `minutes` in `challenge` (5–120); the circle comes back with them in `minutes` and `rule`.
- [x] **Handle the new codes** (section 5): `CIRCLE_NOT_FOUND`, `CIRCLE_OWNER_ONLY`, `CIRCLE_ADMIN_ONLY`, `UNKNOWN_CHALLENGE`, `CIRCLE_LIMIT_REACHED`.

### Invites and members (Phase 4, block 4.5)

Section 4.9 ("Invites" and "Members") has the endpoints.

- [x] **Codes come from the server.** Drop `makeInviteCode` in `createCircle`: the circle `POST /v1/circles` returns already has `inviteCode` and `inviteExpiresOn`. Every member sees the code (share and copy as today); `inviteDaysLeft` keeps working on `inviteExpiresOn`.
- [x] **New code:** add a "New code" action for owners and admins (`canManage`) on the invite or settings screen: `POST /v1/circles/:id/invite`, store the returned circle. The old code stops working at once.
- [x] **Join screen** (`circles/join/index.tsx`): replace `findCircleByCode` with `GET /v1/invites/:code` once `isCompleteCode(code)` (keep `normalizeCode`; any case works on the server). Codes are now 8 characters (see "Hardening" below). 404 `INVITE_INVALID` → the "That code didn't work" state. `isMember: true` → open `/circles/:id`. `full: true` → `circles/join/full`. Otherwise → `circles/join/accept`. Pass the preview along instead of looking the code up again in the bundled data. Debounce: look-ups are limited to 10 an hour per account.
- [x] **Accept screen** (`circles/join/accept.tsx`): the preview's `owner` (`name`, `color`) is the inviter, `challenge` and `memberCount` fill the card. `joinCircle(code, role)` sends `POST /v1/invites/:code/accept { role }` with an `Idempotency-Key` (one per tap, reused on retry), stores the returned circle (map your id to `ME`) and navigates to its `id`. 201 = joined, 200 = you were already in it. 409 `CIRCLE_FULL` → `circles/join/full`; 409 `CIRCLE_LIMIT_REACHED` → show the message; 404 `INVITE_INVALID` → back to the join screen's error state.
- [x] **Full screen** (`circles/join/full.tsx`): read `name`, `maxMembers` and `owner.name` from the preview.
- [x] **Roles:** `setRole(id, memberId, role)` sends `PATCH /v1/circles/:id/members/:memberId { role }` (`me` for yourself) and stores the returned circle. Anyone can change their own; owners and admins anyone's.
- [x] **Admins (new):** owners can make a member an admin or take it away: `PATCH …/members/:memberId { badge: "admin" | null }`. The app has no control for it yet; add one to the members screen for the owner (optional for launch).
- [x] **Remove:** `removeMember(id, memberId)` sends `DELETE /v1/circles/:id/members/:memberId` (204). Admins can't remove other admins: hide the trash icon on admins unless `isOwner`. Never shown on the owner (already the case).
- [x] **A removal renews the invite code (Phase 4 fix).** Removing someone also makes a new code at once (as "New code" does), so the person removed can't rejoin with the code they had. After a 204 from a remove, refetch `GET /v1/circles/:id` and show the new `inviteCode` / `inviteExpiresOn`; tell the remover the code changed (e.g. "We made a new invite code so they can't rejoin with the old one."). Other members get the new code on their next circle fetch; a share sheet still holding the old code will give `INVITE_INVALID`. Leaving on your own doesn't change the code.
- [x] **Leave:** `leaveCircle(id)` sends `DELETE /v1/circles/:id/members/me` (204), then drops it locally. The leave sheet's "Owner role passes to …" text matches the server (`nextOwner`: oldest admin, else oldest member). The last one out deletes the circle.
- [x] **Remove the bundled `joinable` circles** from `src/data/circles.json` (and `findCircleByCode`'s use of them).
- [x] **New inbox items** (section 4.8): "<circle> was closed", "Bisi joined <circle>", "You're no longer in <circle>", "You now look after <circle>". After one of these arrives, refresh `GET /v1/circles`.
- [x] **Handle the new codes** (section 5): `INVITE_INVALID`, `CIRCLE_FULL`, `MEMBER_NOT_FOUND`, `CIRCLE_OWNER_PROTECTED`.

### Testimonies and requests (Phase 4, block 4.8)

Section 4.10 has the endpoints. Every action is server-first: call the route, then store what it returns.

- [x] **Read them from the circle.** `GET /v1/circles/:id` fills `testimonies` and `requests` (the newest 20 of each). Map `memberId` equal to `AppUser.id` to `ME`. A `memberId` that isn't in `members` is someone who left: show "Someone" (as today). For older ones, page `GET /v1/circles/:id/testimonies` / `requests` with `testimoniesNextCursor` / `requestsNextCursor`.
- [x] **Wall label:** "N answered prayers" in `FamilyCircleView` reads `circle.testimonyCount`, not `testimonies.length` (the circle carries at most 20).
- [x] **`addTestimony(id, answered, text, pointId?)`** sends `POST /v1/circles/:id/testimonies { answered, text, pointId? }` with an `Idempotency-Key`. 201 = new, 200 = your testimony with that `pointId` was updated: replace it by `id`. Limits: `answered` 60 (already the sheet's and `testimonyTitle`'s), `text` 5000.
- [x] **Amen:** `toggleAmen` sends `POST …/testimonies/:testimonyId/amen` (with an `Idempotency-Key`) to say it, `DELETE …/amen` to take it back, and stores the returned testimony. Drop the local `amens` list: use each testimony's `saidAmen`.
- [x] **`askForPrayer(id, text, pointId?)`** sends `POST /v1/circles/:id/requests { text, pointId? }` with an `Idempotency-Key` and becomes async (returns the server's `id`). In `new-prayer.tsx`, one call per circle in `shareWith`.
- [x] **`prayForRequest`** sends `POST …/requests/:requestId/prayers` with an `Idempotency-Key`; store the returned request. `prayedToday` keeps working (`prayedByMe` is your last day). It never ticks Prayer.
- [x] **`markRequestAnswered`** sends `POST …/requests/:requestId/answer` (yours only). **`markPointRequestsAnswered(pointId)`** calls it for each of your requests with that `pointId` (the server returns `pointId` on your own requests only).
- [x] **`removeRequest`** sends `DELETE …/requests/:requestId`. Owners and admins may also remove other people's requests and testimonies (`DELETE …/testimonies/:testimonyId`): optional moderation UI.
- [x] **New inbox items** (section 4.8): "Bisi asked for prayer", "Mummy and 2 others prayed for your request", "God answered!". After one arrives, refresh `GET /v1/circles/:id`.
- [x] **Handle the new codes** (section 5): `TESTIMONY_NOT_FOUND`, `REQUEST_NOT_FOUND`, `REQUEST_AUTHOR_ONLY`, `REMOVE_NOT_ALLOWED`.

### Reporting (Phase 5, block 5.5)

Section 4.12 has the route. The app has no report UI yet; this is new work.

- [x] **Add "Report" actions** on another member's testimony and prayer request (a menu on the card), on a member's row in the circle, and in a circle's settings (not for its owner). Never on your own testimony, request or row (`400 CANNOT_REPORT_OWN`).
- [x] **A small sheet:** reason (spam, abuse, inappropriate, other) and an optional note (up to 500 characters; only Lamba staff read it). Send `POST /v1/reports` with an `Idempotency-Key`. `201` and `200` both mean "reported": show "Thanks, our team will take a look." A `200` means you'd already reported it.
- [x] **After reporting a testimony or request,** you may hide it locally for the reporter. When three people report it, the server hides it for everyone: it drops out of the lists and the circle (`testimonyCount` too), and Amen / pray / answer give `404 TESTIMONY_NOT_FOUND` / `REQUEST_NOT_FOUND` (already handled: drop it locally).
- [x] **Staff actions the app will see** (no new handling beyond refreshing circles after a circle inbox item): a removed member gets the existing "You're no longer in <circle>" item; a closed circle gives "<circle> was closed" (from the Lamba team) and then `404 CIRCLE_NOT_FOUND`; a handover gives the new owner "You now look after <circle>" and the old owner "<circle> has a new owner" (section 4.8). A suspended account: see "Suspended accounts" above.
- Reporters aren't told what staff decided; "Thanks, our team will take a look" is the whole answer.
- [x] **Handle the new code** (section 5): `CANNOT_REPORT_OWN`. A `404` from this route (`TESTIMONY_NOT_FOUND`, `REQUEST_NOT_FOUND`, `CIRCLE_NOT_FOUND`, `MEMBER_NOT_FOUND`) means it's gone or you can no longer see it: drop it locally.

### News from Lamba: staff campaigns (Phase 5, block 5.6)

Lamba staff can now send a message to everyone or to a group (e.g. people who haven't opened the app in two weeks) from the admin panel. It arrives through the existing inbox and push pipeline (section 4.8); there is one new switch.

- [x] **Add a "News from Lamba" switch** to `settings/notifications.tsx` (e.g. icon megaphone, "News from Lamba", "Occasional updates from the Lamba team"). Store it as `notifications.announcements` in `src/stores/settings.ts` (**default `true`**, the server's default too) and send it in the `preferences` sync change with the other switches (section 7.5); pull fills it in. Off means no campaign at all: no inbox item and no push. Until the switch ships, nobody can opt out, so please ship it with or before the first campaign.
- [x] **Read `notifications.announcements` from pulls** (`fromServer` in `src/lib/sync-data.ts`): keep it in the store and include it in every `preferences` push (the whole change wins, so leaving it out is fine, but sending it keeps phones in step).
- [x] **The inbox item** (nothing new to handle): a normal server item, `{ id: "srv-…", title, body, href, createdAt, read }`, **no `icon`, `avatar` or `kind`**. Title (≤ 65 characters, one line) and body (≤ 240, may contain a new line) are written by Lamba staff. `href` is one of the app's own screens, never an outside link: `/`, `/notifications`, `/you`, `/circles`, `/circles/challenges`, `/circles/new`, `/circles/join`, `/library`, `/library/bible`, `/library/prayers`, `/library/sermons`, `/bible/plans`, `/bible/plans/<id>`, `/bible/<BOOK>/<chapter>`, `/sermons/<id>`, `/sermons/series/<id>`, `/new-prayer`, `/prayer/journal`, `/settings`, `/settings/notifications`, `/settings/reminder`, `/settings/tracks`, `/settings/badges`, `/settings/recap`, `/settings/year`. With no link it is `/` (Today). Please tell us if any of these screens can't be opened directly.
- [x] **The push:** `{ title, body, channelId: "reminders", data: { url: href, inboxItem } }` for a push-and-inbox campaign (add `inboxItem` on receipt, as for every push), or `{ title, body, channelId: "reminders", data: { url: href } }` with **no `data.inboxItem`** for a push-only campaign (like the evening board). It uses the `reminders` Android channel because it exists on every phone; if you'd rather have its own channel (e.g. `news`, "News from Lamba"), add it to `CHANNELS` and tell us, and we'll switch.
- A campaign may be **inbox only** (no push) or **push only** (no inbox item). People with the switch off, suspended accounts and phones without a push token (for push-only) get nothing. Nobody gets the same campaign twice.

### Bible translations (Phase 6, block 6.1)

Section 4.13 has the routes. The app reads only the bundled KJV today; this adds other English translations from YouVersion, read online.

- [x] **Keep KJV bundled** and the default. It works offline and isn't served by these routes (YouVersion doesn't license KJV to us).
- [x] **A translation picker:** fill it from `GET /v1/bible/translations` (signed in). Store the chosen `id` and `abbreviation`; KJV stays a local option at the top. Refetch the list now and then (it changes rarely); if it fails, offer KJV only.
- [x] **Read a chapter** with `GET /v1/bible/<id>/<BOOK>/<chapter>`, e.g. `/v1/bible/111/JHN/3`. The book is the same USFM code the app already uses (`JHN`, `1CO`). Show `verses[].number` and `text`; a verse with `endNumber` covers several numbers (label it `17-18`). Numbers can skip where a translation leaves a verse out.
- [x] **Show the copyright** (`copyright`, plain text, may have new lines) under every chapter of a YouVersion translation, every time. **The licence requires it.** For example "Public Domain" (BSB) or the full Biblica notice for NIV.
- [x] **Don't save the text for offline use.** The licence allows display, not download. You may keep a chapter only as long as the answer's `Cache-Control: private, max-age=N` says (an hour to a day); after that, fetch it again. No "download this translation" button (decided: only the bundled KJV works offline).
- [x] **Handle the new codes** (section 5): `BIBLE_UNAVAILABLE` (show "can't load, try again" and offer KJV), `TRANSLATION_NOT_FOUND` (the translation was withdrawn: drop it from the picker and fall back to KJV), `CHAPTER_NOT_FOUND` (the translation hasn't got that chapter, e.g. a New Testament only version: show the message, offer KJV).

### Word of the day (Phase 6, block 6.3)

Section 4.14 has the routes. Today the app picks a bundled verse by day of the year (`verseOfTheDay()` in `src/lib/verse-of-the-day.ts`, `src/data/verses.json`); the server now picks one per person, with a line saying why.

- [x] **Load the day's verse from the server.** `GET /v1/me/word-of-the-day?date=<phone's local YYYY-MM-DD>` for the Today card (`VerseCard`), the full screen (`(modals)/verse-of-the-day.tsx`) and the widgets. The shape has the fields the screens already read (`text`, `ref`, `book`, `chapter`, `verse`, `thought`) plus `verseId`, `verseEnd`, `reason` and `source`. Keep it per date (persisted) so the same verse shows all day and offline; refetch when the date changes. The server keeps the same verse for that day however often you ask.
- [x] **Fallback:** offline with nothing cached, or `404 WORD_NOT_AVAILABLE` (no verse approved yet on that server), keep today's bundled pick. Never sign out on these.
- [x] **Show the reason** under the verse on the full screen (and the card if the design has room) when `reason` isn't `null`, e.g. "Because you've been praying about God's provision this week." It only ever names a theme, a book, a sermon topic, a number or a season, never the user's own words. `source: "shared"` (reason `null`) is the verse everyone gets that day: people who turned the personal verse off, and new accounts with fewer than 3 days of activity.
- [x] **Ranges:** `verseEnd` is set for a passage (`"ref": "Lamentations 3:22–23"`). The share, copy, bookmark and "Read chapter" actions use `book` / `chapter` / `verse`, as now.
- [x] **Feedback:** `POST /v1/me/word-of-the-day/feedback { verseId, kind }`. Send `saved` when the user saves (bookmarks) the day's verse, `shared` when they share or copy it, `spoke_to_me` from a "This spoke to me" button (not in the app yet: needs a design), and `skipped` if a "not for me" action is added. Fire and forget; a repeat is harmless (204 again). It shapes later picks. Only for a verse that was the user's word (`404 VERSE_NOT_FOUND` otherwise: drop it).
- [x] **Widgets:** write the fetched `text` and `ref` into the widget props instead of the bundled pick; tapping still opens `lambapp:///verse-of-the-day`. A widget refreshing after midnight may ask for the new date (yesterday, today and tomorrow are allowed).
- [x] **Morning push:** `"Your word for today"` / `"Philippians 4:13 · “I can do all things…”"`, channel `reminders`, `data.url` `/verse-of-the-day`, **push only** (no `data.inboxItem`). It arrives at **07:00** local for everyone, after the app's own 06:00 local reminder, and only while "Daily reminder" is on. On tap open `data.url` (the screen loads the word as above). Open question 15 is decided: keep the local reminder as it is.
- [x] **Personal verse switch:** `personalWordOptIn` (in the `preferences` sync change, default `true`) is now used: off → the shared verse, no reason, and the server forgets the user's theme profile. Add a settings switch ("Personal verse of the day") and send `personalWordOptIn` with the other preferences (it was "leave it out" in 7.5).

### Hardening (block 6.4)

Changes from the pre-launch security and load review. Sections 2, 4, 5 and 7 have the details.

- [x] **8-character invite codes.** New codes look like `LAMBA-7Q2K-M4XP` (8 of the same letters, in two groups of 4). Old 4-character codes (`LAMBA-7Q2K`) keep working until the circle renews them. On the join screen:
  - Accept both lengths.
  - `normalizeCode` must format 8 characters as `LAMBA-XXXX-XXXX`.
  - `isCompleteCode` must be true at 4 or 8 characters (look up at 4, look up again at 8 if the user keeps typing, or wait for a short pause).
  - Widen the input to fit `LAMBA-XXXX-XXXX`.
  - Share text and copy need no change; they use the server's `inviteCode`.
  - Done in `src/lib/circles.ts` (`normalizeCode`, `isCompleteCode`, `tidyCodeInput`) and the join screen: an 8-letter code is looked up at once, a 4-letter one after a short pause.
- [x] **`503 SERVER_BUSY`** ("Lamba is busy right now. Please try again in a moment.") with `Retry-After` (seconds, usually 3) can come from **any** route when the server is overloaded. Nothing was done.
  - Retry after `Retry-After` with backoff, using the same `Idempotency-Key` and the same outbox batch.
  - Don't sign out, and don't drop the outbox.
  - For a foreground action, show the message.
  - Done: React Query retries `SERVER_BUSY` (queries 3 times, mutations and `useAction` 2 to 3 times with the same key) after `Retry-After`, via `src/lib/retry.ts`; then screens show the server's message as before.
- [x] **Sync outbox backs off on 503.** `POST /sync/push` answers `503 SERVER_BUSY` when another device of the same user holds the sync lock for more than 5 s.
  - Keep the batch and retry after `Retry-After` with growing backoff, plus a little jitter so two phones don't retry in step.
  - Don't split or drop the batch.
  - Done in `src/api/sync.ts`: waits at least `Retry-After`, doubling up to 5 minutes, plus up to 25% jitter.
- [x] **New sync rejection `SYNC_LIMIT_REACHED`.** A user can keep at most 3,000 prayer points and 10,000 prayer sessions; deleted ones count.
  - Over the cap, a new one is rejected per change (7.4): drop it from the outbox and show the message once.
  - Updates and deletes of existing rows still work.
  - Done: dropped like other final rejections, with one toast per sync.
- [x] **Idempotent replies over 8 KB aren't kept.** A retry of such a request that already succeeded returns the original status with `data: null` and the header `Idempotent-Body: omitted`. Refetch what you need (e.g. `GET /v1/circles/:id`) instead of reading the body. Today only a big circle could be that large. Done: `postKeyed` returns `null` on such a replay and each caller refetches the circle.
- [x] **Idempotency cap.** At most 500 idempotent actions per user per 24 h. After that: `429 RATE_LIMITED` with `Retry-After`. No app change: `useAction` never retries `RATE_LIMITED`, and screens show its message.
- [x] **Amen and pray are limited** to 60 an hour each per user (`429 RATE_LIMITED`). Debounce the buttons. Already so: the buttons are disabled while sending, `RATE_LIMITED` is never retried, and its message is shown.
- [x] **Per-email sign-in limit.** After 20 wrong passwords for one email within an hour, from any IPs, sign-in answers `429 TOO_MANY_ATTEMPTS` (as the per-device lockout does) until the hour passes or the password is reset. Unknown emails behave the same. No app change: the sign-in form already shows any error's message under the password, as for the per-device lockout.
- [x] **Testimony being reviewed.** Sharing again with the `pointId` of a testimony that is hidden or reported answers `409 TESTIMONY_LOCKED` ("This testimony is being reviewed, so it can’t be changed right now."). Show the message; keep the local text. Done: a toast with the message; the prayer point keeps its testimony text and the wall is left as it was.
- [x] **Public routes are now rate limited:**
  - `GET /sermons` and `/sermons/today`: 600 a minute per IP;
  - `GET /health`: 60 a minute per IP.
  - The sermon list can be up to a minute old (cached on the server).
  - No app change needed: the app calls these a few times per launch at most.

---

## 2. Basics

**Base URL:** `<host>/v1/…`. Every route has the `/v1` prefix. The production and staging hosts are not in the code (see Open questions). Outside production, Swagger is served at `<host>/docs`, without `/v1`.

**Request headers**

| Header | When | Notes |
| --- | --- | --- |
| `Authorization: Bearer <accessToken>` | Every route not marked "public" | |
| `Content-Type: application/json` | Every request with a body, including `DELETE /me` | Without it the body is ignored and you get `VALIDATION_FAILED`. |
| `X-App-Platform` | Always (recommended) | `ios` / `android`. Stored on the session when you sign in. |
| `X-App-Version` | Always (recommended) | e.g. `2.1.0`. Stored on the session. |
| `x-request-id` | Optional | Used as the log id if it matches `^[A-Za-z0-9._-]{1,64}$`, otherwise the server makes a UUID. **It is not echoed back in the response**, so log your own copy. |
| `If-None-Match` | `GET /sermons` | The ETag you got last time. |
| `X-Sync-Import: initial` | `POST /sync/push`, first sign-in upload only | Section 7.8. Any other value is `400 VALIDATION_FAILED`. |
| `Idempotency-Key` | Create actions marked "idempotent" (none yet; `POST /circles` first, in Phase 4) | 8–128 of `A–Z a–z 0–9 _ -` (a UUID). **Required** on those routes. One key per user action, reused on every retry of it. See "Idempotency" below. |

**Success envelope** (the HTTP status is 200, or 201 for sign-up):

```json
{ "data": { "ok": true } }
```

204 (sign-out, push token) and 304 (sermons not modified) have **no body**.

**Error envelope** (every error, every status):

```json
{ "error": { "code": "WRONG_CREDENTIALS", "message": "Wrong email or password" } }
```

`message` is written to be shown to the user as is. For `VALIDATION_FAILED` it is the first problem found, e.g. `"Please enter a valid email address."`. Unknown body keys are dropped silently.

**NUL characters:** a `\u0000` anywhere in a body, query or path is `400 VALIDATION_FAILED` ("Text can’t contain a NUL character (\u0000)."), since the database can't store it. The one exception is `POST /sync/push`: its changes are checked one by one, so a NUL never blocks the whole outbox (encrypted text such as a prayer point keeps it).

**Body size:** every route takes JSON bodies up to 100 kB, except `POST /sync/push`, which takes up to 2 MB. A larger body gets `413 PAYLOAD_TOO_LARGE` ("That’s too much to send at once."). JSON that doesn't parse gets `400 BAD_REQUEST`.

**Rate limits (429)**

- The default is 120 requests a minute, counted **per user** when signed in and per IP otherwise.
- `GET /app-status` is not rate limited. `GET /sermons` and `GET /sermons/today` allow 600 a minute per IP; `GET /health` allows 60 a minute per IP.
- Without sign-in, IPv6 addresses are counted per `/64` network (one phone's or home's range), not per address.
- When a limit is hit: `429 { code: "RATE_LIMITED", message: "Too many tries. Please wait a moment and try again." }` with a `Retry-After` header in seconds. Responses also carry `X-RateLimit-Limit`, `X-RateLimit-Remaining` and `X-RateLimit-Reset`.
- Per-route limits are listed with each endpoint. Sync: 60 pushes and 120 pulls a minute per user.
- `TOO_MANY_ATTEMPTS` (also 429) is a separate thing: a lockout after wrong passwords, per device IP and also per email (20 failures an hour from any IPs). It has no `Retry-After` header, and its message says how many minutes to wait.

**Maintenance (503).** While maintenance is on, **every route except `GET /health` and `GET /app-status`** returns:

```json
{ "error": { "code": "MAINTENANCE", "message": "Lamb is getting a trim. We’ll be back shortly." } }
```

If staff set their own text, that text replaces this message. The check runs before auth, so it applies even to `/auth/refresh`. Show the maintenance screen, keep the tokens, and poll `/app-status`.

**`503 SERVER_BUSY`** ("Lamba is busy right now. Please try again in a moment.") means the server is overloaded: its database connections are all in use, a transaction couldn't start in time, or (sync) another device held the lock too long. It can come from any route and has a `Retry-After` header in seconds. Nothing was done. Retry after the delay with backoff, using the same `Idempotency-Key` or outbox batch, and **don't sign out**.

**`503 AUTH_UNAVAILABLE`** means the server couldn't reach its session store. The message is "We can’t reach your account right now. Please try again in a moment." Nothing changed on the server. Retry later (back off), and **don't sign out**.

**Idempotency (`Idempotency-Key`)**

- The server keeps the first **successful** answer (status and body) for a key for **24 hours**, per user and route. "Route" is the matched route with its ids, so `/v1/circles`, `/v1/circles/` and `/v1/Circles` are one route (a retry spelled differently still replays); a different circle id is a different route. Sending the same key with the same body again returns that answer without doing the action twice, with the header `Idempotent-Replayed: true`. Body key order doesn't matter.
- The same key while the first request is still running: `409 REQUEST_IN_PROGRESS`. Wait a moment and retry with the same key.
- The same key with a different body (or query): `422 IDEMPOTENCY_KEY_REUSED`. You never get the old answer for a different request.
- **Errors are not kept** (4xx and 5xx): retrying the same key after an error runs the action again. Nothing was created by the failed attempt.
- Missing or malformed header on such a route: `400 IDEMPOTENCY_KEY_INVALID`. Two users can use the same key without clashing.
- If the server can't reach Redis: `503 AUTH_UNAVAILABLE` (retry later, don't sign out).
- **Big answers aren't kept.** When the first answer's JSON is over 8 KB, only its status is kept. A replay then returns that status with `{ "data": null }` and the headers `Idempotent-Replayed: true` and `Idempotent-Body: omitted`. The action was done once; refetch what you need.
- **At most 500 kept answers per user per 24 h.** Past that, a new key gets `429 RATE_LIMITED` with `Retry-After` (a replay of an existing key still works).

**Caching**

- `GET /app-status`: `Cache-Control: public, max-age=60`.
- `GET /sermons`: `ETag` plus `Cache-Control: public, max-age=300`. The server keeps the list for up to a minute, so a new or hidden sermon can take that long to show. Send the ETag back in `If-None-Match`. The answer is either `304` with an empty body (keep your copy) or `200` with the new list and a new ETag. Weak tags (`W/"…"`) and `*` match too.
- `GET /sermons/today`: `Cache-Control: public, max-age=300`, no ETag.
- Errors are never cached.

---

## 3. Auth model

| | |
| --- | --- |
| Access token | JWT (HS256), **15 minutes** (`expiresIn: 900`). Send as `Bearer`. |
| Refresh token | Opaque, 43 characters. **Works once**: every refresh returns a new pair. Valid for 30 days from when it was issued. |
| Session | Lives on the server, **30 days, sliding**. Any authenticated request or refresh extends it (at most once an hour). If the phone is unused for 30 days, sign-in is needed again. |
| Revocation | Immediate. An access token stops working on the next request after its session ends. |

**Refresh flow**

1. A call returns `401 SESSION_EXPIRED`.
2. Start **one** `POST /v1/auth/refresh { refreshToken }`, or join the refresh already running.
3. On 200, save both new tokens, then retry the original call once.
4. If the refresh itself returns `401 SESSION_EXPIRED`, the session is over: clear tokens and go to sign-in.
   If it returns `403 ACCOUNT_SUSPENDED`, the account was suspended by Lamba staff: clear tokens, go to sign-in and show the message.
5. If it returns 503 (`AUTH_UNAVAILABLE` or `MAINTENANCE`) or a network error, keep the tokens and try later.

You can also refresh ahead of time, shortly before `expiresIn` runs out, through the same single-flight path.

**Replay rule.** Sending a refresh token that was already used ends the whole session, and the answer is `401 SESSION_EXPIRED`. That covers a stolen copy, a second tab or task, or two refreshes racing. So:

- Share one in-flight refresh across the whole app, including background tasks and widgets.
- If a refresh request fails with **no response** (timeout or offline), the token may have been spent anyway. A retry may then end the session. See Open questions.

**Which 401 is which**

| Code | Meaning | App action |
| --- | --- | --- |
| `SESSION_EXPIRED` | The access token expired, **or** the session ended (signed out elsewhere, password reset, account deleted, replay) | Refresh once (single-flight). If the refresh fails with 401, sign out locally. |
| `UNAUTHORIZED` | No token, or a malformed or forged one | Refreshing won't help with a missing token. If you had a token, try one refresh. Otherwise go to sign-in. |
| `ACCOUNT_NOT_FOUND` | The user no longer exists | Clear tokens, go to sign-in. |
| `WRONG_CREDENTIALS`, `SOCIAL_SIGN_IN_FAILED` | Returned by the sign-in routes | Show the message. **Don't** refresh. |
| `ACCOUNT_SUSPENDED` (403) | Lamba staff suspended the account (sign-in and refresh) | Clear tokens, show the message on the sign-in screen. **Don't** refresh or retry. |

**Sign-out:** `POST /v1/auth/sign-out` ends only this session. Clear local tokens even if the call fails.

**Events that end sessions**

| Event | Sessions ended |
| --- | --- |
| Password reset by email link | All sessions |
| Change password | All sessions except this one |
| Delete account | All sessions |
| Refresh-token replay | That one session |
| Account suspended by Lamba staff | All sessions; refresh and every sign-in then answer `403 ACCOUNT_SUSPENDED` |
| "Sign out everywhere" by Lamba staff (support) | All sessions (refresh answers `401 SESSION_EXPIRED`) |
| Account deleted by Lamba staff | All sessions (as delete account) |

---

## 4. Endpoints

All paths below start with `/v1`. The user object (`AppUser`) is the same everywhere and matches `User` in `src/stores/auth.ts`. `campus` is left out when the user hasn't set one:

```json
{
  "id": "0b6c3c2e-8f0e-4d4a-9a39-3f7f1e0c2b11",
  "name": "Treasure Odetokun",
  "email": "user@example.com",
  "emailVerified": false,
  "joinedAt": "2026-11-02T10:00:00.000Z",
  "campus": "CCI Lekki"
}
```

**AuthResult** is what sign-up, sign-in, refresh, Google and Apple return:

```json
{
  "data": {
    "user": { "...AppUser" },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9…",
    "refreshToken": "q3J9x…43 chars",
    "expiresIn": 900
  }
}
```

**Every route can also return:** `503 MAINTENANCE` (except health and app-status), `429 RATE_LIMITED` (where rate limited), `400 VALIDATION_FAILED` (where there is input) and `500 INTERNAL`. Authenticated routes can also return `401 UNAUTHORIZED`, `401 SESSION_EXPIRED` and `503 AUTH_UNAVAILABLE`. Those aren't repeated below.

### 4.1 Health and app status

**`GET /health`**: public, 60 a minute per IP, works during maintenance. The answer is cached for 5 seconds. For uptime checks; the app doesn't need it.
- 200: `{ "data": { "status": "ok", "db": "ok", "redis": "ok" } }`
- 503 `UNHEALTHY`: `"The service isn’t ready yet. (db: down, redis: ok)"`

**`GET /app-status?platform=ios|android`**: public, not rate limited, works during maintenance. Any other `platform` value is ignored (never a 400).
- 200:
  ```json
  { "data": { "minVersion": "2.0.0", "maintenance": false, "message": null,
              "storeUrl": "https://apps.apple.com/app/id0000000000",
              "statusUrl": "https://status.example.com" } }
  ```
  `storeUrl` and `statusUrl` are left out when not set. The shape matches `AppStatusResponse` in `src/lib/app-status.ts`. If the server can't read its settings, it answers `{ minVersion: "0.0.0", maintenance: false, message: null }`, which never blocks anyone.

### 4.2 Sermons

**`GET /sermons`**: public, not rate limited. Optional `If-None-Match`.
- 200 (with `ETag`): newest first. The shape is the same as `sermons.json` plus `publishedAt`.
  ```json
  { "data": { "playlistId": "PLgoPFqS4_psq0du-ff2pxvCn7Of8rjSJu",
              "sermons": [ { "id": "a-4A2-g0uk8", "title": "The Sure Mercies of David", "duration": 2676,
                             "preacher": "Apostle Emmanuel Iren", "series": "WOFBEC 2026", "part": 1,
                             "topic": "faith", "publishedAt": "2026-11-30T18:00:00.000Z" } ] } }
  ```
  `preacher`, `series`, `part` and `topic` are left out when empty. `topic` is one of `faith | prayer | purpose | family | finance | purity`.
- 304: no body.

**`GET /sermons/today?date=YYYY-MM-DD`**: public, not rate limited. `date` is the phone's local day. Without it, today in Lagos is used.
- 200: `{ "data": { …Sermon } }`
- 400 `VALIDATION_FAILED`: `"Please send the date as YYYY-MM-DD."`
- 404 `SERMON_NOT_FOUND`: `"There’s no sermon to show yet. Please check back soon."`

### 4.3 Email auth

Strength rules for new passwords (sign-up, reset, change) return `400 WEAK_PASSWORD` with one of these messages:

| Rule | Message |
| --- | --- |
| At least 8 characters | `"Your password needs at least 8 characters."` |
| At most 72 bytes | `"That password is too long. Please use a shorter one."` |
| Not in the 10,000 most common passwords | `"That password is too common and easy to guess. Please choose another."` |
| Not the email, the part of the email before `@`, or the name | `"Your password can’t be your email or name. Please choose another."` |

**`POST /auth/sign-up`**: public, 10 a minute per IP.
- Body: `{ "name": "Treasure Odetokun", "email": "user@example.com", "password": "a long passphrase", "timezone": "Africa/Lagos" }`. `name` is 1 to 80 characters. `email` is trimmed and lower-cased. `timezone` is optional.
- **201**: AuthResult (`emailVerified: false`). A welcome email and a verify email are sent; a mail failure never fails sign-up.
- Errors:
  - 400 `WEAK_PASSWORD`
  - 400 `VALIDATION_FAILED`
  - 409 `EMAIL_IN_USE`: `"Email already in use"`
  - 503 `AUTH_UNAVAILABLE`

**`POST /auth/sign-in`**: public, 20 a minute per IP.
- Body: `{ "email": "…", "password": "…" }`
- 200: AuthResult.
- Errors:
  - 401 `WRONG_CREDENTIALS`: `"Wrong email or password"`. Also returned for accounts that only use Google or Apple.
  - 429 `TOO_MANY_ATTEMPTS`: after 5 failures for the same email from the same IP, sign-in pauses for 15 minutes. Message: `"Too many tries. Please wait 15 minutes and try again, or reset your password."`
  - 503 `AUTH_UNAVAILABLE`

**`POST /auth/refresh`**: public, 30 a minute per IP.
- Body: `{ "refreshToken": "…" }`
- 200: AuthResult (new pair; the user is re-read, so this also refreshes `emailVerified`).
- Errors:
  - 401 `SESSION_EXPIRED`: unknown, expired or replayed token. A replay also ends the session.
  - 400 `VALIDATION_FAILED`: `"Please sign in again."`
  - 503 `AUTH_UNAVAILABLE`
  - 503 `MAINTENANCE`

**`POST /auth/sign-out`**: auth required.
- No body.
- **204**, no body. Also removes the push token this session registered (section 4.7).

**`POST /auth/verify-email`**: public, 20 a minute per IP. Works signed in or out.
- Body: `{ "token": "<from the link>" }`
- 200: `{ "data": { "user": { …AppUser, "emailVerified": true } } }`
- Errors:
  - 400 `LINK_INVALID`: `"This link has expired or was already used. Ask for a new one."` The same message covers unknown, used and expired links (links last 24 hours).
  - 400 `VALIDATION_FAILED`: `"This link isn’t complete. Please open it from the email again."`

**`POST /auth/verify-email/resend`**: auth required, **3 an hour** per user.
- No body.
- 200: `{ "data": { "ok": true } }`. If the user is already verified, nothing is sent. A new link makes older links stop working.
- Errors:
  - 401 `ACCOUNT_NOT_FOUND`
  - 503 `AUTH_UNAVAILABLE`: the email couldn't be queued.
  - 429 `RATE_LIMITED`

**`POST /auth/forgot-password`**: public, 10 a minute per IP.
- Body: `{ "email": "…" }`
- 200: `{ "data": { "ok": true } }`. **The answer is always the same**, whether the account exists or not.
  - At most 3 emails an hour per address; extra requests are quietly dropped.
  - Accounts without a password get an email saying how they sign in (Google or Apple) instead of a reset link.
- Errors: 503 `AUTH_UNAVAILABLE`

**`POST /auth/reset-password`**: public, 10 a minute per IP.
- Body: `{ "token": "<from the link>", "password": "new password" }`
- 200: `{ "data": { "ok": true } }`. **Every session is signed out**, including this phone if it was signed in. Send the user to sign-in.
- Errors:
  - 400 `LINK_INVALID`: the link lasts 1 hour and works once.
  - 400 `WEAK_PASSWORD`: the link still works, so the user can try again.
  - 400 `VALIDATION_FAILED`
  - 503 `AUTH_UNAVAILABLE`: nothing changed.

### 4.4 Google and Apple

Both routes are public and allow 20 a minute per IP. Both return the same **200 AuthResult** as email sign-in. The rules:

- A Google or Apple account the server already knows signs in its user.
- A new one whose email already has a Lamba account is **linked** only if both Google/Apple and Lamba have verified that email. Otherwise the answer is `409 ACCOUNT_EXISTS`.
- Otherwise a new account is created with no password, `emailVerified: true`, and the name from the provider (or `"Friend"`), **but only if Google or Apple has verified the email**. If it hasn't, no account is made and the answer is `400 SOCIAL_EMAIL_UNVERIFIED`.
- A first sign-in with no email at all is `400 SOCIAL_EMAIL_MISSING`.

**`POST /auth/google`**
- Body: `{ "idToken": "<Google ID token>", "timezone": "Africa/Lagos" }`. The token's audience must be one of the server's `GOOGLE_CLIENT_IDS` (iOS, Android and web client ids).

**`POST /auth/apple`**
- Body:
  ```json
  { "identityToken": "<Apple identity token>", "authorizationCode": "<optional>",
    "name": { "givenName": "Treasure", "familyName": "Odetokun" }, "timezone": "Africa/Lagos" }
  ```
- `name` may also be a plain string. Apple sends the name only on the first sign-in, so pass it then. It never overwrites an existing name.
- Send `authorizationCode` whenever Apple gives one. The server needs it to revoke the Apple link when the account is deleted. A failed code exchange never fails sign-in.
- Later Apple sign-ins may carry no email. That is normal.

**Errors** (the messages say "Google" or "Apple" to match the route):

| Status | Code | Message (Google version) |
| --- | --- | --- |
| 401 | `SOCIAL_SIGN_IN_FAILED` | `"We couldn’t confirm your Google sign-in. Please try again."` |
| 409 | `ACCOUNT_EXISTS` | `"This email already has a Lamba account. Please sign in with your email and password, or reset your password if you’ve forgotten it."` (the same text on both routes) |
| 400 | `SOCIAL_EMAIL_MISSING` | Google: `"Google didn’t share your email address with us. Please allow it and try again, or sign up with your email."` Apple: `"Apple didn’t share your email address with us. In your iPhone’s Settings, open your name → Sign in with Apple, stop using Lamba there, then try again."` |
| 400 | `SOCIAL_EMAIL_UNVERIFIED` | `"Google hasn’t confirmed your email address yet. Please confirm it with Google and try again, or sign up with your email."` Only for a new account. On the Apple route every "Google" becomes "Apple". |
| 503 | `SIGN_IN_METHOD_UNAVAILABLE` | `"Signing in with Google isn’t available right now. Please use your email and password."` (not set up on the server) |
| 400 | `VALIDATION_FAILED` | `"Please sign in with Google again."` / `"Please sign in with Apple again."` (token missing) |
| 503 | `AUTH_UNAVAILABLE` | |

### 4.5 Account (`/me`), all routes need auth

**`GET /me`**: default rate limit.
- 200:
  ```json
  { "data": { "user": { …AppUser }, "signInMethods": ["password", "google"] } }
  ```
  `signInMethods` is a subset of `"password" | "google" | "apple"`, always in that order.
- Errors: 401 `ACCOUNT_NOT_FOUND`

**`PATCH /me`**: 10 per 15 minutes per user. Send at least one of `name`, `email`, `campus`, `timezone`.
- Body (all optional):
  ```json
  { "name": "Treasure O.", "email": "new@example.com", "campus": "CCI Lekki", "timezone": "Africa/Lagos",
    "currentPassword": "…" }
  ```
  - `name`: 1 to 80 characters.
  - `campus`: up to 100 characters. `""` or `null` clears it.
  - `timezone`: must be a real IANA zone, otherwise `VALIDATION_FAILED` with the message `"We don’t recognise that time zone. Please check your phone’s settings."`
  - Sending the same email as now counts as no change and needs no confirmation.
- **Changing the email needs confirmation.** Password accounts send `currentPassword`. Accounts without a password send `"provider": "google", "idToken": "…"` or `"provider": "apple", "identityToken": "…"`, issued within the last 5 minutes (the token's `iat`; up to 60 seconds in the future is tolerated). An older token is `REAUTH_FAILED`.
  - A password account that sends no `currentPassword` (or sends a provider instead) gets `CURRENT_PASSWORD_REQUIRED`. An account without a password that sends no provider (or sends `currentPassword`) gets `CONFIRM_WITH_PROVIDER`.
- 200: `{ "data": { "user": { …AppUser } } }`.
  - If the email changed, `emailVerified` is now `false`.
  - A verify link goes to the new address and a notice goes to the old one.
  - Links sent to the old address stop working.
- Errors:
  - 400 `VALIDATION_FAILED`: `"There’s nothing to save."` and others.
  - 400 `CURRENT_PASSWORD_REQUIRED`: `"Please enter your current password to change your email."`
  - 400 `WRONG_PASSWORD`: `"That isn't your current password"`
  - 400 `CONFIRM_WITH_PROVIDER`
  - 400 `PROVIDER_NOT_LINKED`
  - 400 `REAUTH_FAILED`
  - 409 `EMAIL_IN_USE`: only checked after the confirmation passes.
  - 429 `TOO_MANY_ATTEMPTS`
  - 401 `ACCOUNT_NOT_FOUND`
  - 503 `SIGN_IN_METHOD_UNAVAILABLE`

**`POST /me/password`**: 10 an hour per user.
- Body: `{ "currentPassword": "…", "newPassword": "…" }`
- 200: `{ "data": { "ok": true } }`. This session stays signed in, every other session ends, and a "password changed" email is sent.
- Errors:
  - 400 `WRONG_PASSWORD`
  - 400 `SAME_PASSWORD`: `"Pick a password you haven’t used here"`
  - 400 `WEAK_PASSWORD`
  - 400 `NO_PASSWORD`: `"You sign in with Google or Apple, so there’s no Lamba password to change."`
  - 400 `VALIDATION_FAILED`
  - 429 `TOO_MANY_ATTEMPTS`
  - 401 `ACCOUNT_NOT_FOUND`
  - 503 `AUTH_UNAVAILABLE`: nothing changed.

**`DELETE /me`**: 10 an hour per user. This is permanent, with no soft delete.
- Body, password accounts: `{ "password": "…" }`
- Body, accounts without a password: `{ "provider": "google", "idToken": "…" }` or `{ "provider": "apple", "identityToken": "…" }`. The token must have been issued within the last 5 minutes and must belong to a Google or Apple account already linked to this user.
- How the body is read:
  - a `provider` key: a provider confirmation;
  - a `password` key: a password confirmation;
  - neither (an empty body, `{}`, or only unknown keys): the answer says what this account needs, `CONFIRM_WITH_PASSWORD` or `CONFIRM_WITH_PROVIDER`;
  - a JSON list or a plain value: `VALIDATION_FAILED`.
- Provider checks, in order: no Google / Apple identity of that kind on the account is `PROVIDER_NOT_LINKED`; a token that doesn't verify, belongs to another Google / Apple account, or was issued more than 5 minutes ago (up to 60 seconds in the future is tolerated) is `REAUTH_FAILED`.
- 200: `{ "data": { "ok": true } }`. Every session ends and an "account deleted" email is sent. Clear local data (`finishAccountDeletion()` in `src/lib/account.ts`).
- Circles: you leave every circle. A circle you own passes to its oldest admin, else its oldest member (they're told); a circle where you were the only member is deleted. Worth a line on the delete screen if you own circles.
- Errors:
  - 400 `CONFIRM_WITH_PASSWORD`: `"Please enter your password to delete your account."` (password account sent an empty body or a provider body)
  - 400 `CONFIRM_WITH_PROVIDER`: `"You sign in with Google or Apple, so please confirm by signing in with it again."` (account without a password sent an empty body or a password body)
  - 400 `WRONG_PASSWORD`
  - 400 `PROVIDER_NOT_LINKED`: `"Your account doesn’t use Google. Please confirm with the way you sign in."`
  - 400 `REAUTH_FAILED`: `"We couldn’t confirm it’s you. Please sign in with the Google account you use for Lamba."` Returned when the token is invalid, older than 5 minutes, or for a different Google or Apple account.
  - 400 `VALIDATION_FAILED`
  - 429 `TOO_MANY_ATTEMPTS`
  - 401 `ACCOUNT_NOT_FOUND`
  - 503 `AUTH_UNAVAILABLE`: nothing was deleted.
  - 503 `SIGN_IN_METHOD_UNAVAILABLE`: `"Confirming with Google isn’t available right now. Please try again later."`

**Password lockout for account changes:** change password, delete account and the email-change confirmation share one counter. After 5 wrong passwords, all three pause for 15 minutes (`429 TOO_MANY_ATTEMPTS`). This never blocks sign-in.

### 4.6 Reading plans and challenges

**`GET /plans`**: public, not rate limited. Optional `If-None-Match`.
- 200 (with `ETag`, `Cache-Control: public, max-age=300`): the reading plans in the app's order, the same shape as `src/data/reading-plans.json` (`ReadingPlan` in `src/lib/plans.ts`). Plans staff have hidden are left out.
  ```json
  { "data": [ { "id": "gospels-30", "title": "Gospels in 30 days", "icon": "book", "color": "track-bible", "tone": "blue",
                "summary": "Matthew to John, about 10 minutes a day.",
                "description": "Walk with Jesus through all four Gospels, about three chapters a day.",
                "minutes": 10, "tag": "Start here", "challenge": "gospels-30",
                "days": [ { "book": "MAT", "from": 1, "to": 3, "title": "The birth and baptism of Jesus" } ] } ] }
  ```
  `darkText`, `readers`, `meta`, `tag` and `challenge` are left out when empty, as in the app's file; a day's `to` is left out for a single chapter.
- 304: no body.

**`GET /plans/mine`**: signed in (default rate limit). Optional `If-None-Match`.
- 200 (with `ETag`, `Cache-Control: private, no-cache`): every plan the caller is on (has `planProgress` they haven't left), **hidden ones included**, in the same order and shape as `GET /plans`. `[]` when they are on none. Use it for plans missing from `GET /plans` (a plan staff hid after the user started it).
- 304: no body. 401 as any signed-in route.

**`GET /challenges`**: public, not rate limited. Optional `If-None-Match`.
- 200 (with `ETag`, `Cache-Control: public, max-age=300`): the challenges in the app's order, the same shape as `challenges` in `src/data/circles.json`.
  ```json
  { "data": [ { "id": "prayer-21", "title": "21 Days of Prayer", "kind": "prayer", "days": 21,
                "rule": "Pray {minutes} min daily", "minutes": 30, "icon": "hand-heart", "color": "prayer" },
              { "id": "gospels-30", "title": "Gospels in 30 days", "kind": "reading", "days": 30,
                "rule": "Read 3 chapters daily", "icon": "book", "color": "bible" } ] }
  ```
  `minutes` is left out when empty. `kind` is `prayer | reading`. As in `trackForChallenge`, the server counts a `reading` challenge from the Bible track and every other one (fasting and thanks included) from Prayer.
- 304: no body.

### 4.7 Push tokens, need auth

A "device" is a signed-in session: each session has at most one token. Platform values are the app's `Platform.OS`.

**`POST /me/push-token`**: 30 an hour per user. Call it after sign-in and on every start once notifications are allowed, and whenever the token changes.
- Body:
  ```json
  { "token": "ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]", "platform": "ios" }
  ```
  - `token`: `ExponentPushToken[…]` or `ExpoPushToken[…]`, exactly as `getExpoPushTokenAsync()` returns it (the part in brackets: 1–200 of `A–Z a–z 0–9 _ -`).
  - `platform`: `"ios"` or `"android"`.
- 204, no body. Safe to repeat: the same token just updates its "last seen" time.
- A new token from the same session replaces the one this session sent before. Tokens from your other phones stay.
- If another account registered the same token (a shared or resold phone), it moves to this account, so pushes follow whoever is signed in. (A known, accepted trade-off: calling this on every start is what puts a phone's token back if it was ever moved away.)
- When Expo later says a token is no longer registered, the server deletes it only if it wasn't registered again since that push. So calling this on every start (as above) is enough after a reinstall; nothing else to do.
- Errors: 400 `VALIDATION_FAILED` ("That isn’t a valid push token." or "Please send the platform: ios or android."), 429 `RATE_LIMITED`.

**`DELETE /me/push-token`**: 30 an hour per user.
- Body: `{ "token": "ExponentPushToken[…]" }`, or **no body** to remove the token this session registered (what sign-out wants).
- 204, no body. Only removes your own token; anything else (unknown token, already removed, now someone else's) is still 204.
- Errors: 400 `VALIDATION_FAILED` (a `token` that isn't an Expo token), 429 `RATE_LIMITED`, 503 `AUTH_UNAVAILABLE` (no body and the server couldn't look up this session's token).

**Sign-out** (`POST /auth/sign-out`) now also removes this session's token. **Delete account** removes all of them.

Per-circle switches: `PATCH /circles/:id/me/notifications` (section 4.9). The global switches already sync in `preferences.notifications`.

### 4.7a Setting up push notifications, step by step

The server side is done: it stores tokens (4.7), queues every notification, and sends through Expo. The app has to get a token and hand it over. Tapping a push already works: `src/hooks/useNotifications.ts` opens `data.url`, which the server sets.

**1. Development build.** Push tokens don't work in Expo Go. Build once and install it on a real phone (simulators can't receive pushes):

```bash
npx eas-cli@latest build --profile development --platform android
npx eas-cli@latest build --profile development --platform ios   # needs a paid Apple Developer account
```

`app.json` already has `extra.eas.projectId` (`c526ff88-…`), which `getExpoPushTokenAsync` needs.

**2. Credentials, so Expo can reach the phones.**

- **Android (FCM):** in the Firebase console, add a project (or reuse the Google Cloud one) and an Android app with package `com.treasure.lamba`. Then:
  - Download `google-services.json`, put it in the app root, and set `"android": { "googleServicesFile": "./google-services.json" }` in `app.json`.
  - Under Project settings → Service accounts, generate a private key (JSON).
  - Upload it with `npx eas-cli@latest credentials -p android` → *Google Service Account* → *FCM V1*.
  - Without this, Android tokens are created but every push fails.
- **iOS (APNs):** `npx eas-cli@latest credentials -p ios` → *Push Notifications* → let EAS create the push key. Also tick **Push Notifications** for `com.treasure.lamba` under Apple Developer → Identifiers.

**3. Fill in `registerForPushNotifications()`** in `src/lib/notifications.ts` (today it returns `null`):

```ts
import Constants from "expo-constants";
import * as Device from "expo-device"; // already installed

import { api } from "@/api/axiosinstance";

export async function registerForPushNotifications(): Promise<string | null> {
  if (!supported || !Device.isDevice) return null;          // simulators can't get a token
  if (!(await requestNotificationPermission())) return null; // also creates the Android channels
  const projectId = Constants.expoConfig?.extra?.eas?.projectId;
  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
  await api.post("/me/push-token", { token, platform: Platform.OS }); // 204; baseURL already ends in /v1
  return token;
}
```

**4. When to call it:**

- after sign-in and sign-up;
- on every app start while signed in (cheap: the server upserts the same row);
- when the user turns on a notification switch in Settings;
- from `Notifications.addPushTokenListener` when the token changes.

Ignore failures (no permission, offline) and try again next start.

**5. At sign-out,** call `DELETE /v1/me/push-token` with no body **before** `POST /v1/auth/sign-out`, so the phone stops getting the old account's pushes.

**6. Show a push's item at once.** In `addNotificationReceivedListener`, add `notification.request.content.data.inboxItem` to the inbox store (section 4.8).

**7. Test it:**

1. Sign in on the dev build and allow notifications.
2. Ask the backend developer to confirm a `PushToken` row exists for your account.
3. Send a test from https://expo.dev/notifications with your token, or trigger a real one: have a second account join your circle (you get "X joined …"). Turn on **Circle activity** in Settings first; it is off by default.
4. The backend **worker** must be running (`npm run start:worker:dev`). It sends pushes and emails.

**Common problems:**

| Symptom | Fix |
|---|---|
| `getExpoPushTokenAsync` throws "projectId" | Pass `projectId` as above, and rebuild. |
| Token saved but nothing arrives on Android | FCM V1 key not uploaded (step 2). |
| Nothing arrives on iOS | APNs key missing, or a simulator (use a real device). |
| Circle pushes never come | "Circle activity" is off (the default), the circle's own switch is off, or the worker isn't running. |
| Pushes go to the wrong account after switching users | The sign-out `DELETE` (step 5) is missing. |

### 4.8 Inbox, needs auth

Block 4.3. Read and dismiss go through sync (`inboxItem`, 7.5); this route loads the list.

**`GET /me/inbox?cursor=…&limit=…`**: default rate limit.
- `limit`: 1–50, default 20. `cursor`: the `nextCursor` of the previous page (opaque; leave it out for the newest page).
- 200: your items, newest first, **dismissed ones left out**. Each is the app's `InboxItem` with `createdAt` (ISO) instead of `minutesAgo`; `icon`, `avatar` and `kind` are left out when empty.
  ```json
  { "data": {
      "items": [
        { "id": "srv-milestone-7-2b0c…", "title": "New badge: 7-day streak",
          "body": "A whole week with God. Lamb is throwing a party.",
          "href": "/settings/badges", "icon": "badge",
          "createdAt": "2026-12-15T07:30:00.000Z", "read": false },
        { "id": "srv-0b6f0c1e-2f7a-4c1b-9d55-6f1f6d1d9a10", "title": "Bisi nudged you",
          "body": "Family prayer altar · Day 8. Your 30 minutes are waiting.",
          "href": "/circles/7d3e…", "avatar": { "letter": "B", "color": "bg-track-bible" },
          "createdAt": "2026-12-15T07:21:00.000Z", "read": true }
      ],
      "nextCursor": "eyJ0IjoiMjAyNi0xMi0xNVQwNzoyMTowMC4wMDBaIiwiaSI6InNydi0wYjZm4oCmIn0" } }
  ```
  `nextCursor` is `null` on the last page.
- Errors: 400 `VALIDATION_FAILED` (a cursor that isn't one of ours, or a bad `limit`).

**Names in old items stay.** An item's text is written when it happens. If the person in it later deletes their account, your item still says "Bisi nudged you" (only the name; nothing else of theirs). That's on purpose; there's nothing to do in the app.

**What makes items.** The server only (phones can't create them):

| Kind | Title / body | `href` | Push respects |
| --- | --- | --- | --- |
| Milestone badge (when a `milestone` change is first stored) | `BADGES` text from `claimMilestone`, `icon: "badge"` | `/settings/badges` | no push (inbox only) |
| Nudge | "Bisi nudged you" / "Family prayer altar · Day 8. Your 30 minutes are waiting." | `/circles/:id` | Circle activity + circle `nudges` |
| Stood in the gap | "Tobi stood in the gap for you" / "Tobi prayed for you today. Your shared streak is safe." (block 4.7: the cover is for your today and arrives at once) | `/circles/:id` | Circle activity + circle `nudges` |
| Invite | "Pastor Seun invited you" / `Join "Lekki Youth cell" · 9 members · 21 Days of Prayer`, `kind: "invite"` | `/circles/join` | always |
| New request | "Bisi asked for prayer" / "<circle> · Pray with them today." | `/circles/:id` | Circle activity |
| Prayed for your request | "Mummy prayed for your request", batched: "Mummy and 2 others prayed for your request" | `/circles/:id` | Circle activity |
| Answered prayer | "God answered!" / "Bisi shared an answered prayer in <circle>." (`icon: "answered"`; the prayer's text is never sent) | `/circles/:id/testimonies` | Circle activity |
| New sermon | "New sermon: <title>" / "<preacher> · Watch it today or save it for later." (`icon: "sermon"`) | `/sermons/:id` | Daily reminder |
| Evening board (push only, no `data.inboxItem`; 4.9) | "3 of 5 done, your turn" / "<circle> · There’s still time before midnight." At 23:xx on the member's own clock, once per circle per day, only to doers not done or covered today (the board's count: done includes covered; supporters aren't counted; no challenge = Prayer). Not sent when nobody in the circle is done yet, or after the challenge's last day | `/circles/:id` | Circle activity + circle `evening` (off by default) |
| Circle closed (to every other member when the owner deletes it) | "<circle> was closed" / "<owner> closed this circle. Your own streak and history are safe." | `/circles` | Circle activity |
| Someone joined (to the owner) | "Bisi joined <circle>" / "Say hello and pray together today." | `/circles/:id` | Circle activity |
| You were removed (inbox only) | "You're no longer in <circle>" / "You can join again if someone sends you a new code." | `/circles` | no push |
| You're the owner now (the owner left or deleted their account) | "You now look after <circle>" / "The owner left, so the circle is yours now. …" | `/circles/:id` | Circle activity |
| Circle closed by the Lamba team (to every member) | "<circle> was closed" / "The Lamba team closed this circle. Your own streak and history are safe." The circle is then `404 CIRCLE_NOT_FOUND`: drop it from the store | `/circles` | Circle activity |
| You're the owner now, set by the Lamba team | "You now look after <circle>" / "The Lamba team made you the owner. You can invite people and change the challenge." | `/circles/:id` | Circle activity |
| Your circle has a new owner, set by the Lamba team (to the old owner, who stays a member) | "<circle> has a new owner" / "The Lamba team made Bisi the owner. You're still in the circle." Refresh `GET /v1/circles/:id` (your badge is gone) | `/circles/:id` | Circle activity |
| News from Lamba (staff campaign, 5.6) | Staff-written title / body, no icon or avatar; may be inbox only or push only (then no `data.inboxItem`) | an allow-listed app screen, `/` by default | News from Lamba (`notifications.announcements`) |
| Word of the day (push only, no `data.inboxItem`; 6.3) | "Your word for today" / "Philippians 4:13 · “I can do all things through Christ…”" (verse text cut at about 110 characters). At 07:00 local for everyone; once a day. Never the reason line | `/verse-of-the-day` | Daily reminder |

The milestone badge and the circle membership items (4.5) work now; the other circle kinds arrive with their blocks (4.7–4.9). Switches are checked when the push is sent; the inbox gets the item either way. A push to a circle you've left is skipped.

**Batching.** The first "prayed for your request" waits 15 minutes; more prayers in that window update the same push and inbox item (same `id`, new title, unread again) instead of adding lines. After it is sent, the next prayer starts a new window and a new item.

**Push payload** (Expo): `{ title, body, channelId, data: { url, inboxItem } }`, where `data.inboxItem` is `{ id, title, body, href, icon?, avatar?, kind?, createdAt }`.

### 4.9 Circles, need auth

Blocks 4.4 and 4.5. Shapes are the app's `Circle` (`src/lib/circles.ts`), with the gaps listed below. Members are other people: each one comes with **display info only** (user id, name, colour, role, badge), never an email.

**`Circle`** as the server sends it today:

```json
{
  "id": "5a7d2c4e-1f9b-4e8a-9c3d-2b6f0e1a7c55",
  "name": "Adeyemi family",
  "type": "family",
  "inviteCode": "LAMBA-7Q2K-M4XP",
  "inviteExpiresOn": "2026-12-22",
  "maxMembers": 12,
  "standInGapPerWeek": 1,
  "challenge": { "id": "prayer-21", "label": "21 Days of Prayer", "rule": "Pray 45 min daily",
                 "minutes": 45, "startedOn": "2026-12-15", "totalDays": 21 },
  "members": [
    { "id": "0b6c3c2e-8f0e-4d4a-9a39-3f7f1e0c2b11", "name": "Tobi Adeyemi", "color": "green",
      "role": "doer", "badge": "owner", "doneToday": true, "detail": "Prayed 45 min" },
    { "id": "9d1e7a40-55c2-4b7e-8f61-0c3a2b9e4d10", "name": "Bisi", "color": "coral",
      "role": "supporter", "doneToday": false, "detail": "Cheering" }
  ],
  "testimonies": [],
  "requests": [],
  "partner": null,
  "notify": { "finishes": true, "nudges": true, "evening": false }
}
```

(One circle's response, `GET /circles/:id`, also carries `testimonyCount`, `testimoniesNextCursor` and `requestsNextCursor`, and fills `testimonies` / `requests`: section 4.10.)

- **`members[].id` is the member's user id.** The app's own row is the one whose `id` equals `AppUser.id`: map it to `ME` (`"me"`) when storing, as `src/lib/circles.ts` expects. Members are the people still in the circle, oldest first (the owner first for a new circle). `badge` is left out for plain members. `color` is given by join order (`green`, `coral`, `teal`, `blue`, `rose`, `purple`, `prayer`), so everyone in a circle has a different one.
- **`challenge`:** `label` is the challenge's title, `rule` has the minutes filled in, `minutes` only for prayer challenges (the circle's own, 5–120, or the challenge's default when none was sent), `startedOn` the circle's first day. `null` when there is none.
- **`inviteCode` / `inviteExpiresOn`:** the circle's live code and its last day on your calendar, for every member. `null` when the code has expired: hide sharing; owners and admins can get a new one (`POST /circles/:id/invite`).
- **`notify`** is your own switches for this circle only.
- **The board (block 4.6)** is part of every circle response; there is no separate board call. Refresh the circle (`GET /circles/:id`) when the circle screen opens and after your own sync push; the server caches a board for up to 60 seconds and clears it when a member's day changes.
  - `members[].doneToday`: the member did the challenge's track (Prayer, or Bible for reading challenges; Prayer when there is no challenge) **on their own local day**, or someone stood in the gap for them today. Supporters are never counted (always `false`).
  - `members[].detail`: `"Prayed 30 min"` (today's finished sessions), `"Prayed today"`, `"Read today"`, `"Covered by Bisi"`, `"Cheering"` (supporters), or `""` when not yet (the row already shows "Not yet"). Never anything a member wrote.
  - Your own row: keep using your local `isDone` (`useMe`) as today; the server's value for you can lag until your push lands.
  - `partner` (partner circles): `streak` is the shared streak (days in a row both of you were done or covered, from the challenge's start; it waits for the partner furthest behind in time zone before a day counts as missed); `todayTracks` is what your partner did today, e.g. `["Bible", "Prayer · 25 min"]` (`[]` → "Nothing yet"). `focus` stays `""` (hide the focus card). `stoodInGap` comes with 4.7. `partner` is `null` for family and group circles; they have no shared streak number in the app.
  - Example partner circle: `"partner": { "partnerId": "9d1e…", "streak": 6, "focus": "", "todayTracks": ["Bible", "Prayer · 25 min"] }`.
- **Not filled yet** (the app should show its empty states, not crash):
  - `testimonies` and `requests`: `[]` in `GET /circles` (the list). One circle's response fills them (section 4.10).
  - For a partner circle alone: `{ "partnerId": "", "streak": 0, "focus": "", "todayTracks": [] }`.

**`POST /circles`**: needs `Idempotency-Key` (section 2). 10 an hour per user.
- Body: the app's `NewCircle`, as `createCircle` gets it:
  ```json
  { "name": "Adeyemi family", "type": "family",
    "challenge": { "id": "prayer-21", "label": "21 Days of Prayer", "rule": "Pray 30 min daily",
                   "minutes": 30, "startedOn": "2026-12-15", "totalDays": 21 } }
  ```
  - `name`: trimmed, 1–40 characters. `type`: `family` / `group` / `partner`.
  - `challenge`: what `startChallenge` returns, or `null`. Only `id` and `minutes` (5–120, prayer challenges; ignored for reading) are read; the server sets `label`, `rule`, `totalDays` and `startedOn` (today on your account's time zone).
- 201: the new `Circle`. You are its owner (`badge: "owner"`) and a doer. `maxMembers` is 12, or 2 for `partner`. It already has an invite code for 7 days (go straight to the invite screen).
- The same `Idempotency-Key` again returns the same circle (`Idempotent-Replayed: true`), never a second one.
- Errors: 400 `VALIDATION_FAILED` ("Please give your circle a name.", "Circle names can be up to 40 characters.", "Please pick the kind of circle: family, group or partner.", "Please pick at least 5 minutes." / "Please pick at most 120 minutes."), 400 `UNKNOWN_CHALLENGE`, 400 `IDEMPOTENCY_KEY_INVALID`, 409 `CIRCLE_LIMIT_REACHED` (already in 20 circles), 409 `REQUEST_IN_PROGRESS`, 422 `IDEMPOTENCY_KEY_REUSED`, 429 `RATE_LIMITED`.

**`GET /circles`**
- 200: `{ "data": [Circle, …] }`, every circle you're in, oldest first (new ones at the end, as `createCircle` adds them).

**`GET /circles/:id`**
- 200: `{ "data": Circle }`.
- 404 `CIRCLE_NOT_FOUND`: not a member (never joined, left, removed), or the circle doesn't exist or was deleted. Drop the circle from the store.

**`PATCH /circles/:id`**: owner or admin (`canManage`).
- Body: `{ "name"?: string, "challenge"?: CircleChallenge | null }`, at least one.
  ```json
  { "name": "Adeyemi home" }
  { "challenge": { "id": "psalms-7" } }
  { "challenge": null }
  ```
  - The **same** challenge id as now keeps `startedOn` (the app's restart with new minutes in `circles/[id]/challenge.tsx`); another id starts today; `null` stops it. The `minutes` sent are kept (none sent: the challenge's default).
- 200: the updated `Circle` (use it for `renameCircle` / `setChallenge`).
- Errors: 400 `VALIDATION_FAILED` ("Please send a new name or challenge."), 400 `UNKNOWN_CHALLENGE`, 403 `CIRCLE_ADMIN_ONLY`, 404 `CIRCLE_NOT_FOUND`.

**`DELETE /circles/:id`**: owner only (`isOwner`).
- 204, no body. The circle and everything in it are gone for everyone. Every other member gets an inbox item "<circle> was closed" (and a push if Circle activity is on).
- Errors: 403 `CIRCLE_OWNER_ONLY`, 404 `CIRCLE_NOT_FOUND`.

**`PATCH /circles/:id/me/notifications`**: any member; changes only your own switches.
- Body: any of `{ "finishes"?: boolean, "nudges"?: boolean, "evening"?: boolean }` (the keys of `CircleNotify`), at least one. `setNotify(id, key, value)` sends `{ [key]: value }`.
- 200: all three, `{ "data": { "finishes": true, "nudges": false, "evening": true } }`.
- Defaults for a new member: `finishes` and `nudges` on, `evening` off (as the app).
- Errors: 400 `VALIDATION_FAILED` ("Please send at least one switch.", "Please send true or false."), 404 `CIRCLE_NOT_FOUND`.

#### Invites (block 4.5)

Codes look like `LAMBA-7Q2K-M4XP`: `LAMBA-` and 8 of `A–Z 2–9` without `0 O 1 I L` (your `CODE_LETTERS`), in two groups of 4 (block 6.4). Codes made before that have 4 characters (`LAMBA-7Q2K`) and keep working until renewed. Any case works, with or without `LAMBA-` and the middle dash. A code lasts 7 days from when it was made; a new one stops the old one at once. Look-up and accept are limited to **10 an hour per account and 30 an hour per IP**, each (429 `RATE_LIMITED`, with `Retry-After`).

**`POST /circles/:id/invite`**: owner or admin (`canManage`). No body.
- 201: the `Circle` with its new `inviteCode` / `inviteExpiresOn`.
- Errors: 403 `CIRCLE_ADMIN_ONLY`, 404 `CIRCLE_NOT_FOUND`.

**`GET /invites/:code`**: before joining (the join, accept and full screens).
- 200:
  ```json
  { "data": {
      "id": "5a7d2c4e-1f9b-4e8a-9c3d-2b6f0e1a7c55", "code": "LAMBA-7Q2K-M4XP",
      "name": "Adeyemi family", "type": "family",
      "memberCount": 4, "maxMembers": 12, "full": false, "isMember": false,
      "challenge": { "id": "prayer-21", "label": "21 Days of Prayer", "rule": "Pray 45 min daily",
                     "minutes": 45, "startedOn": "2026-12-15", "totalDays": 21 },
      "owner": { "name": "Tobi Adeyemi", "color": "green" },
      "expiresOn": "2026-12-22" } }
  ```
  - `full: true` → show `circles/join/full` (accepting would be 409 `CIRCLE_FULL`). `isMember: true` → just open `/circles/:id`. `owner` is the inviter on the accept screen (`null` only in odd cases: show "Join <name>"). Nothing else about the members is shown before you join.
- Errors: 404 `INVITE_INVALID` for an unknown, mistyped, expired or revoked code, all alike ("This code is wrong or has expired. Codes last 7 days. Ask for a fresh one."), 429 `RATE_LIMITED`.

**`POST /invites/:code/accept`**: needs `Idempotency-Key` (one per tap, reused on retry).
- Body: `{ "role": "doer" | "supporter" }` (the accept screen's choice).
- 201: the `Circle` you joined (you're in `members`, with no badge and the default switches). 200: you were already in it; the same circle, nothing changed (your role stays).
- The owner gets "Bisi joined <circle>".
- Someone who left can join again with the live code. Someone who was **removed** needs a code made after the removal: removing a member renews the circle's code, so the one they had is `404 INVITE_INVALID`.
- Errors: 400 `VALIDATION_FAILED` ("Please pick doer or supporter."), 400 `IDEMPOTENCY_KEY_INVALID`, 404 `INVITE_INVALID`, 409 `CIRCLE_FULL` ("This circle is full. Ask the owner to make room, or start your own circle."), 409 `CIRCLE_LIMIT_REACHED` (already in 20 circles), 409 `REQUEST_IN_PROGRESS`, 422 `IDEMPOTENCY_KEY_REUSED`, 429 `RATE_LIMITED`.

#### Members (block 4.5)

`:memberId` is a member's `id` (their user id) or `me` for yourself.

**`PATCH /circles/:id/members/:memberId`**
- Body: `{ "role"?: "doer" | "supporter", "badge"?: "admin" | null }`, at least one.
  ```json
  { "role": "supporter" }
  { "badge": "admin" }
  { "badge": null }
  ```
  - `role`: your own, always (`me`); anyone's if you're the owner or an admin.
  - `badge`: the owner only. `"admin"` makes them an admin, `null` a plain member. The owner's own badge can't change: ownership only passes when the owner leaves.
- 200: the updated `Circle`.
- Errors: 400 `VALIDATION_FAILED` ("Please send a new role or badge.", "Please pick doer or supporter.", "Please send \"admin\" or null."), 403 `CIRCLE_ADMIN_ONLY` (someone else's role, as a plain member), 403 `CIRCLE_OWNER_ONLY` (a badge, as an admin), 403 `CIRCLE_OWNER_PROTECTED` (the owner's badge), 404 `MEMBER_NOT_FOUND`, 404 `CIRCLE_NOT_FOUND`.

**`DELETE /circles/:id/members/:memberId`**: remove someone, or leave (`me`).
- 204, no body.
- **Leave** (`me`, or your own id): anyone. If you own the circle, the oldest admin becomes the owner, or the oldest member if there are no admins (your `nextOwner`); they get "You now look after <circle>". If you were the last one, the circle is deleted. Then drop it locally.
- **Remove** (anyone else): owner or admin. Only the owner removes an admin; nobody removes the owner. The removed person gets an inbox item "You're no longer in <circle>" (no push) and the circle is 404 for them from now on. **The circle's invite code is renewed in the same step** (new code, 7 days; the old one stops working), so they can only come back with a code someone sends them again. Refetch the circle to show the new `inviteCode`.
- Errors: 403 `CIRCLE_ADMIN_ONLY`, 403 `CIRCLE_OWNER_ONLY` (an admin removing an admin), 403 `CIRCLE_OWNER_PROTECTED` (the owner), 404 `MEMBER_NOT_FOUND` (not in the circle any more), 404 `CIRCLE_NOT_FOUND`.

**Deleting your account** hands your circles over the same way as leaving (section 4.5, `DELETE /me`).

Nudges and stand in the gap: section 4.11. Testimonies and requests: section 4.10.

### 4.10 Testimonies and requests, need auth

Block 4.8. Members only: anyone else gets `404 CIRCLE_NOT_FOUND`, as for the circle. Every text is encrypted with its **author's** key and only decrypted to show it to members of that circle; nothing anyone writes goes into a notification.

**`Testimony`** (the app's, plus `saidAmen`):

```json
{
  "id": "6f1c2d3e-4a5b-4c6d-8e9f-0a1b2c3d4e5f",
  "memberId": "9d1e7a40-55c2-4b7e-8f61-0c3a2b9e4d10",
  "date": "2026-12-15T07:30:00.000Z",
  "answered": "Healing for Grandma",
  "text": "Grandma came home today.",
  "amens": 3,
  "saidAmen": true,
  "pointId": "1734250000000"
}
```

**`CircleRequest`** (the app's):

```json
{
  "id": "0b6f0c1e-2f7a-4c1b-9d55-6f1f6d1d9a10",
  "memberId": "9d1e7a40-55c2-4b7e-8f61-0c3a2b9e4d10",
  "text": "Please pray for my exams on Friday.",
  "createdAt": "2026-12-15T07:30:00.000Z",
  "prayedCount": 4,
  "prayedByMe": "2026-12-15",
  "answeredAt": "2026-12-16T09:00:00.000Z",
  "pointId": "1734250000000"
}
```

- `memberId` is the author's user id (map yours to `ME`). It may be someone who has left: their words stay; show "Someone". A deleted account's words are gone.
- `pointId` is only sent on **your own** testimonies and requests (point ids are made on each phone).
- `prayedCount`: every "I prayed for this" (one per member per day). `prayedByMe`: the last day **you** prayed for it, on your calendar (left out if never); `prayedToday` compares it with today. `answeredAt` is left out until answered.
- Lists: `GET /v1/circles/:id/testimonies?cursor=&limit=` and `GET /v1/circles/:id/requests?cursor=&limit=` → `{ "items": [...], "nextCursor": "…" | null }`, newest first, `limit` 1–50 (default 20). Requests come newest first; keep sorting with `sortRequests` (waiting before answered). A bad cursor is `400 VALIDATION_FAILED`.
- **In the circle:** `GET /v1/circles/:id` (and every route that returns one circle: create, update, new code, member changes, accept) fills `testimonies` and `requests` with the newest 20 of each, and adds `"testimonyCount": 12`, `"testimoniesNextCursor": "…" | null`, `"requestsNextCursor": "…" | null`. `GET /v1/circles` (the list) keeps `[]` and has none of these keys; `GET /v1/invites/:code` never has any.

**Testimonies:**

- `POST /v1/circles/:id/testimonies { "answered": "Healing for Grandma", "text": "Grandma came home today.", "pointId": "1734250000000" }`: `Idempotency-Key` required. `answered` 1–60 characters, `text` 1–5000, both trimmed; `pointId` optional. → `201` the testimony. With a `pointId` you already shared in this circle: `200`, your testimony is updated in place (same id, date and Amens), unless it is hidden by moderation or has an open report: then `409 TESTIMONY_LOCKED` and nothing changes. A new one tells everyone else "God answered!" / "Bisi shared an answered prayer in <circle>." (no text). 30 an hour per user. Works in partner circles too.
- `DELETE /v1/circles/:id/testimonies/:testimonyId` → 204. The author, or the circle's owner or an admin (`403 REMOVE_NOT_ALLOWED`).
- `POST /v1/circles/:id/testimonies/:testimonyId/amen` (`Idempotency-Key` required) → `200` the testimony. Once per member: again changes nothing. 60 an hour per user.
- `DELETE /v1/circles/:id/testimonies/:testimonyId/amen` → `200` the testimony (takes it back; without one, changes nothing).

**Requests:**

- `POST /v1/circles/:id/requests { "text": "Please pray for my exams on Friday.", "pointId": "1734250000000" }`: `Idempotency-Key` required. `text` 1–200 characters, trimmed. → `201` the request. Everyone else gets "Bisi asked for prayer" (no text). 30 an hour per user.
- `POST /v1/circles/:id/requests/:requestId/prayers` (`Idempotency-Key` required) → `200` the request. "I prayed for this": once per member per day, **your** day (your account's time zone); a second tap the same day changes nothing. **It never ticks Prayer.** The asker gets "Mummy prayed for your request", or "Mummy and 2 others…" (prayers within 15 minutes are grouped into one push); nothing when you pray for your own. 60 an hour per user.
- `POST /v1/circles/:id/requests/:requestId/answer` → `200` the request with `answeredAt`. Only the asker (`403 REQUEST_AUTHOR_ONLY`); again changes nothing.
- `DELETE /v1/circles/:id/requests/:requestId` → 204. The asker, or the circle's owner or an admin (`403 REMOVE_NOT_ALLOWED`).

Errors: `404 TESTIMONY_NOT_FOUND` / `REQUEST_NOT_FOUND` (deleted, hidden by moderation, or in another circle: drop it locally), `400 VALIDATION_FAILED` (the message never repeats the text), `429 RATE_LIMITED`.

### 4.11 Nudges and stand in the gap, need auth

Block 4.7. Members only: anyone else (and anyone who left) gets `404 CIRCLE_NOT_FOUND`. Both need an `Idempotency-Key` and return **`201` and the whole circle** (the same as `GET /v1/circles/:id`).

**Who can be helped** (both routes, the app's `needsHelp`): another member (`memberId` is their user id; yours or `"me"` → `400 NOT_FOR_YOURSELF`), still in the circle (`404 MEMBER_NOT_FOUND`), a doer (`409 MEMBER_NOT_DOER`), not done today on **their** calendar (`409 MEMBER_ALREADY_DONE`) and not covered today (`409 MEMBER_ALREADY_COVERED`). Checked again at the moment of saving, so if they finish their own prayer while you are on the cover screen you get `409 MEMBER_ALREADY_DONE` (your weekly cover isn't spent): show the message and refresh the circle.

**`POST /v1/circles/:id/nudges`**

```json
{ "memberId": "9d1e7a40-55c2-4b7e-8f61-0c3a2b9e4d10" }
```

- Once per person, circle and day: **your** day (your account's time zone). Again → `409 NUDGE_ALREADY_SENT`. 30 an hour per user.
- They get "Ada nudged you" / "Family prayer altar · Day 8. Your 30 minutes are waiting." (reading challenges: "Today’s reading is waiting."; no challenge: "Family prayer altar. Your prayer time is waiting."). The push respects their "Circle activity" and the circle's `nudges` switch; the inbox item is always made.
- 201: the circle, with `"nudgedToday": ["9d1e7a40-…"]`.

**`POST /v1/circles/:id/gaps`**

```json
{ "memberId": "9d1e7a40-55c2-4b7e-8f61-0c3a2b9e4d10", "sessionId": "1734250000000" }
```

- `sessionId` is **your** prayer session (its sync id), already pushed (`404 SESSION_NOT_FOUND` otherwise, also for someone else's id), finished (`409 SESSION_NOT_FINISHED`), from **your** today (its `date`; `409 SESSION_NOT_TODAY`), and never used for a cover before, in any circle (`409 SESSION_ALREADY_USED`).
- One cover per member per day (their day), from anyone (`409 MEMBER_ALREADY_COVERED`).
- At most `standInGapPerWeek` covers by you in this circle per week, Monday to Sunday on your calendar (`409 GAP_LIMIT_REACHED`). Two covers at the same moment can't both pass.
- The cover counts on the board for the member's today (`doneToday: true`, `detail: "Covered by Ada"`) and for the shared streak; **never** for their own streak or `dayTrack`s. Other members see it at once.
- They get "Ada stood in the gap for you" / "Ada prayed for you today. Your shared streak is safe." (same switches as a nudge). 10 an hour per user.
- 201: the circle, with `"gaps": { "coveredToday": ["9d1e7a40-…"], "leftThisWeek": 0 }`.

**New fields on every circle** (list and one circle):

```json
{
  "nudgedToday": ["9d1e7a40-55c2-4b7e-8f61-0c3a2b9e4d10"],
  "gaps": { "coveredToday": [], "leftThisWeek": 1 },
  "partner": { "partnerId": "…", "streak": 9, "focus": "", "todayTracks": [],
               "stoodInGap": { "note": "", "date": "2026-12-15" } }
}
```

- `nudgedToday`: who you nudged here today (your calendar). `gaps.coveredToday`: who you covered, on each one's today. `gaps.leftThisWeek`: covers you have left this week (never below 0). Both only about **you**.
- `partner.stoodInGap` (partner circles): your partner covered you on your today or yesterday; `date` is the day covered. `note` is always `""` (no note is kept). Left out otherwise.

**Decided:**
- The cover push says "Tobi prayed for you today. Your shared streak is safe." Reword `gap.tsx` to match (see the §1 checklist).
- A cover takes no note. Hide the note card when `note` is `""`.
- Covers are for **today** only; yesterday's misses can't be covered.
- A nudge is allowed in a circle with no challenge, as the app already allows.
- A cover can't be undone; there is no route for it.

### 4.12 Reports, need auth

Block 5.5. Report a testimony, prayer request, circle or person you can see. Only Lamba staff see reports; nobody in the circle is told who reported.

**`POST /v1/reports`** (`Idempotency-Key` required)

```json
{
  "targetType": "testimony",
  "targetId": "6f1c2d3e-4a5b-4c6d-8e9f-0a1b2c3d4e5f",
  "reason": "abuse",
  "note": "This isn't a testimony, it's an advert."
}
```

- `targetType`: `testimony`, `request`, `circle` or `user`. `targetId`: the testimony's, request's or circle's `id`, or the person's user id (`members[].id`).
- `reason`: `spam`, `abuse`, `inappropriate` or `other` (default `other`). `note`: optional, up to 500 characters, trimmed. It is encrypted and only staff read it; it is never sent back.
- **What you can report:** a testimony or request in a circle you're in, a circle you're in, a person who shares a circle with you. Anything else (another circle's item, one already removed or hidden, a circle you left) → `404` with the item's code: `TESTIMONY_NOT_FOUND`, `REQUEST_NOT_FOUND`, `CIRCLE_NOT_FOUND` or `MEMBER_NOT_FOUND`.
- **Not your own:** yourself, your own testimony or request, a circle you own → `400 CANNOT_REPORT_OWN`.
- **Once:** one open report per person and item. Reporting again while yours is open → `200` with the same report (the new reason and note are ignored). A retry with the same `Idempotency-Key` replays the first answer.
- `201`:

```json
{ "id": "0b6f…", "targetType": "testimony", "targetId": "6f1c…", "reason": "abuse", "status": "open", "createdAt": "2026-12-15T07:30:00.000Z" }
```

- **Three people** reporting the same testimony or request hide it for everyone until staff look (see section 4.10: it disappears from the lists and the circle). Circles and people are only flagged for staff; nothing is closed or suspended automatically.
- 20 an hour per user (`429 RATE_LIMITED`).

### 4.13 Bible translations, need auth

Block 6.1. English translations from YouVersion. KJV isn't here: it stays bundled in the app. Both routes use the normal rate limit (120 a minute per user).

**`GET /v1/bible/translations`**

- 200 (`Cache-Control: private, max-age=N`, at most a day), sorted by abbreviation:

```json
{ "data": [
  { "id": 3034, "abbreviation": "BSB", "name": "Berean Standard Bible", "language": "en",
    "copyright": "Public Domain" },
  { "id": 111, "abbreviation": "NIV", "name": "New International Version", "language": "en",
    "copyright": "The Holy Bible, New International Version® NIV®\nCopyright © 1973, 1978, 1984, 2011 by Biblica, Inc.®\nUsed by Permission of Biblica, Inc.® All rights reserved worldwide." }
] }
```

- Today it lists 14: AMP, BSB, EASY, FBV, GNV, LSV, NASB1995, NASB, NIrV, NIV, NIVUK, PEV, TCENT, WEBUS. TPT, TOJB2011, WMB and WMBBE are hidden on purpose (decided); their chapters answer `404 TRANSLATION_NOT_FOUND`, so drop one from a saved choice and fall back to KJV. Use `id` in the chapter route; show `abbreviation` and `name` in the picker.
- 503 `BIBLE_UNAVAILABLE`: YouVersion can't be reached (or isn't set up on this server).

**`GET /v1/bible/:translation/:book/:chapter`**, e.g. `/v1/bible/3034/JHN/3`

- `translation`: an `id` from the list. `book`: a USFM code (`JHN`; lower case works too). `chapter`: 1 up to the book's chapter count.
- 200 (`Cache-Control: private, max-age=N`, or `private, no-store`):

```json
{ "data": {
  "translation": { "id": 3034, "abbreviation": "BSB", "name": "Berean Standard Bible" },
  "book": "JHN",
  "chapter": 3,
  "reference": "John 3",
  "verses": [
    { "number": 1, "text": "Now there was a man of the Pharisees named Nicodemus, a leader of the Jews." },
    { "number": 16, "text": "For God so loved the world that He gave His one and only Son, that everyone who believes in Him shall not perish but have eternal life." }
  ],
  "copyright": "Public Domain"
} }
```

- `verses` are plain text: no headings, footnotes or HTML. Poetry lines are joined with spaces. `endNumber` appears only on a verse that covers several numbers.
- **Show `copyright` with the chapter.** The licence requires it.
- 400 `VALIDATION_FAILED`: `"Please send the translation id from /bible/translations."`, `"Please send the book as a USFM code, like JHN."`, `"Please send the chapter as a number."` or `"That book doesn’t have that many chapters."`
- 404 `TRANSLATION_NOT_FOUND`: not one we offer (unknown, not licensed, not English, or hidden: TPT, TOJB2011, WMB, WMBBE).
- 404 `CHAPTER_NOT_FOUND`: this translation hasn't got that book or chapter (TCENT is New Testament only).
- 503 `BIBLE_UNAVAILABLE`: YouVersion can't be reached right now.

### 4.14 Word of the day, need auth

Block 6.3. One verse per person per day from the curated library (only verses a pastor approved), with a line saying why. Normal rate limit.

**`GET /v1/me/word-of-the-day?date=YYYY-MM-DD`**

- `date`: the phone's local day. Optional (default: today on the account's `timezone`). Yesterday, today and tomorrow on that calendar are allowed.
- 200, the same answer all day (worked out by the server at 02:00 local, or on the first ask):

```json
{ "data": {
  "date": "2026-12-16",
  "verseId": "PHP.4.19",
  "ref": "Philippians 4:19",
  "book": "PHP",
  "chapter": 4,
  "verse": 19,
  "verseEnd": null,
  "text": "But my God shall supply all your need according to his riches in glory by Christ Jesus.",
  "translation": "KJV",
  "thought": "Not some of your need. All of it, from riches that don't run out.",
  "reason": "Because you've been praying about God's provision this week.",
  "source": "personal"
} }
```

- The shared verse (personal verse off, or fewer than 3 days of activity): the same shape with `"reason": null, "source": "shared"`; everyone gets the same one that day.
- **Turning the personal verse off** (`personalWordOptIn: false`) takes effect on the next GET: today's (and yesterday's) word keeps its verse but comes back with `"reason": null, "source": "shared"`; tomorrow's, even if already fetched, is replaced by the shared verse. Drop any reason you cached for those days. The morning push never shows the reason.
- Reasons the server can send: "Because you've been praying about {theme} this week.", "You're reading through {book}. Here's a word from it." (or "… from close by."), "From your reading in {book}, a word on {theme}.", "Picking up from {topic}, this week's sermon theme.", "A fresh start for today.", "{n} days with God. Here's a word to celebrate.", "God answered. A word of thanks for today.", "A word for {Advent | Easter | the new year}.", "A word on {theme} for today." Show it as plain text.
- 400 `WORD_DATE_OUT_OF_RANGE`: a date other than yesterday, today or tomorrow (check the phone's clock and `timezone`). 400 `VALIDATION_FAILED`: not `YYYY-MM-DD`.
- 404 `WORD_NOT_AVAILABLE`: no verse has been approved on this server yet. Use the bundled pick.

**`POST /v1/me/word-of-the-day/feedback`**

- Body `{ "verseId": "PHP.4.19", "kind": "spoke_to_me" | "saved" | "shared" | "skipped" }`. 204, no body.
- Safe to repeat: the server keeps one per verse and kind (a repeat only refreshes its time).
- 404 `VERSE_NOT_FOUND`: that verse was never your word of the day. 400 `VALIDATION_FAILED`: missing `verseId`, another `kind`, or a NUL character in `verseId`.

---

## 5. Error codes

Messages are copied from `messages.config.ts`. Where a message is built per request, the variant is noted. A status of "per change" means the code never comes back as an HTTP error: it is a `reason` in the `rejected[]` list of a 200 push answer (section 7.4).

| Code | Status | Message | Suggested app behaviour |
| --- | --- | --- | --- |
| `VALIDATION_FAILED` | 400, or per change | First problem found, e.g. "Please enter a valid email address." (default "Some details are missing or not quite right.") | Show it inline on the form. In a push: a bug in the app's change; drop it from the outbox and log it. |
| `BAD_REQUEST` | 400 | Something about that request wasn’t right. | Bug: log it, show the message. |
| `IDEMPOTENCY_KEY_INVALID` | 400 | That couldn’t be sent safely. Please update the app and try again. | Bug: an idempotent route got no `Idempotency-Key`, or a malformed one. Log it. |
| `UNAUTHORIZED` | 401 | Please sign in again. | Token missing or bad: go to sign-in (one refresh first if you had a token). |
| `SESSION_EXPIRED` | 401 | Your session has ended. Please sign in again. | Single-flight refresh, then retry. If the refresh fails, sign out locally. |
| `ACCOUNT_NOT_FOUND` | 401 | We couldn’t find your account. Please sign in again. | Clear tokens, go to sign-in. |
| `ACCOUNT_SUSPENDED` | 403 | Your account has been suspended. Contact support if you think this is a mistake. | Lamba staff suspended the account. Returned by sign-in (email, Google, Apple) and refresh. Clear tokens, go to the sign-in screen and show the message there (not a toast that disappears); **don't retry or refresh**, and don't offer "Forgot password" as the fix. Signing in again works once staff lift the suspension. |
| `WRONG_CREDENTIALS` | 401 | Wrong email or password | Show on the sign-in form. No refresh. |
| `SOCIAL_SIGN_IN_FAILED` | 401 | We couldn’t confirm your Google sign-in. Please try again. ("Apple" on the Apple route) | Show it and let the user retry. No refresh. |
| `FORBIDDEN` | 403 | You don’t have access to that. | Generic fallback; circle routes use their own codes. |
| `NOT_FOUND` | 404 | We couldn’t find that. | Unknown route: a bug. |
| `SERMON_NOT_FOUND` | 404 | There’s no sermon to show yet. Please check back soon. | Fall back to the bundled list or an empty state. |
| `EMAIL_IN_USE` | 409 | Email already in use | Show on the email field. |
| `ACCOUNT_EXISTS` | 409 | This email already has a Lamba account. Please sign in with your email and password, or reset your password if you’ve forgotten it. | Send the user to email sign-in, with "Forgot password" at hand. |
| `CONFLICT` | 409 | That has already been done. | Generic fallback; specific codes are listed below. |
| `IMPORT_ALREADY_DONE` | 409 | Your history from this phone was already uploaded. New changes will sync as usual. | First sign-in upload only (7.8). Nothing in that push was applied. Set `migratedLocalData` and send the same changes as normal pushes (no header). Don't show it. |
| `REQUEST_IN_PROGRESS` | 409 | We’re still working on that. Please wait a moment. | The first request with this `Idempotency-Key` is still running. Retry shortly with the **same** key; you'll get its answer. Don't show it. |
| `IMPORT_WINDOW_CLOSED` | 409 | Your history from this phone can only be uploaded in your first 30 days. New changes will sync as usual. | Same handling as `IMPORT_ALREADY_DONE`. |
| `IDEMPOTENCY_KEY_REUSED` | 422 | That doesn’t match what was sent before. Please try again. | Bug: one `Idempotency-Key` was used for two different requests. Make a new key for the new action. |
| `PAYLOAD_TOO_LARGE` | 413 | That’s too much to send at once. | Bug on most routes (limit 100 kB). On `/sync/push` (limit 2 MB): split the batch in two and send each half. |
| `WEAK_PASSWORD` | 400 | One of the 4 strength messages in 4.3 ("Please choose a stronger password." is the default) | Show on the password field. |
| `WRONG_PASSWORD` | 400 | That isn't your current password | Show on the password field. **Stay signed in.** |
| `SAME_PASSWORD` | 400 | Pick a password you haven’t used here | Show on the new password field. |
| `NO_PASSWORD` | 400 | You sign in with Google or Apple, so there’s no Lamba password to change. | Hide "Change password" (use `signInMethods`). |
| `LINK_INVALID` | 400 | This link has expired or was already used. Ask for a new one. | Offer "Resend" or "Send a new reset link". |
| `SOCIAL_EMAIL_MISSING` | 400 | Google didn’t share your email address with us. Please allow it and try again, or sign up with your email. (Apple has its own text) | Show it. |
| `SOCIAL_EMAIL_UNVERIFIED` | 400 | Google hasn’t confirmed your email address yet. Please confirm it with Google and try again, or sign up with your email. | Only when signing in would create a new account. Show it and offer email sign-up. |
| `CONFIRM_WITH_PASSWORD` | 400 | Please enter your password to delete your account. | Show the password field (also the answer to an empty `DELETE /me` body on a password account). |
| `CURRENT_PASSWORD_REQUIRED` | 400 | Please enter your current password to change your email. | Show the password field on the profile screen. |
| `CONFIRM_WITH_PROVIDER` | 400 | You sign in with Google or Apple, so please confirm by signing in with it again. | Run the native Google or Apple sign-in, then resend (also the answer to an empty `DELETE /me` body on an account without a password). |
| `PROVIDER_NOT_LINKED` | 400 | Your account doesn’t use Google. Please confirm with the way you sign in. ("Apple" variant) | Use a method from `signInMethods`. |
| `REAUTH_FAILED` | 400 | We couldn’t confirm it’s you. Please sign in with the Google account you use for Lamba. ("Apple" variant) | Run a new native sign-in (the token is invalid, more than 5 minutes old, or for another account). |
| `DATE_IN_FUTURE` | per change | That day hasn’t happened yet. Please check the date on your phone. | Final. The day is after the user's today + 1 (in the account's time zone): the phone's date or zone is wrong. Drop the change, show the message once. |
| `DATE_TOO_OLD` | per change | That day is too far back to change now. | Final. More than 3 days back (or before 2020-01-01 in the first upload). Drop the change and remove the local tick or grace day, so the phone agrees with the server's streak. |
| `GRACE_DAY_LIMIT` | per change | You’ve already used both grace days for that month. | Final. Drop it and remove the local grace day (another phone probably spent one first). |
| `PRAYER_NEEDS_SESSION` | per change | Prayer is ticked when you finish a prayer session. | Final. A `dayTrack` for `prayer` with no finished session behind it. Push the session instead (it ticks Prayer); drop the `dayTrack`. |
| `UNKNOWN_CHANGE_TYPE` | per change | This version of Lamba sent something we can’t save yet. Please update the app. | Final for this server. Drop it and log it (a type the server doesn't know). |
| `ID_TAKEN` | per change | That item couldn’t be saved. Please try again. | Only for the optional `id` of `dayTrack` / `graceDay`. Resend without `id` (the server makes one). Best: never send those ids. |
| `UNKNOWN_SERMON` | per change | We couldn’t find that sermon. | Final. The sermon id isn't on the server (e.g. from the bundled `sermons.json`). Drop it. |
| `UNKNOWN_PLAN` | per change | We couldn’t find that reading plan. | Final. The plan id isn't seeded on the server. Drop it and log it. |
| `UNKNOWN_INBOX_ITEM` | per change | We couldn’t find that notification. | Final. Only server-made items can be marked read or dismissed. Drop it. |
| `CLOCK_AHEAD` | per change | Your phone’s clock is ahead. Please set the time automatically and try again. | Retry. Keep the change, re-stamp its times with server-corrected time (7.6) and push again. Suggest automatic time. |
| `KEY_UNAVAILABLE` | per change | We couldn’t save that private note right now. It’s still on your phone; we’ll try again. | Retry later with backoff. A server-side problem with private text (points, sessions, sermon notes); the rest of the push was applied. |
| `UNKNOWN_CHALLENGE` | 400 | We couldn’t find that challenge. Please pick another one. | Circles (4.9): the challenge id isn't on the server. Refresh `GET /challenges` and let the user pick again. |
| `CIRCLE_OWNER_ONLY` | 403 | Only the circle’s owner can do that. | Circles: hide the action unless `isOwner`; on this answer, refresh the circle. |
| `CIRCLE_ADMIN_ONLY` | 403 | Only the circle’s owner or admins can do that. | Circles: hide the action unless `canManage`; on this answer, refresh the circle. |
| `CIRCLE_NOT_FOUND` | 404 | We couldn’t find that circle. You may no longer be in it. | Circles: you're not in it any more, or it was deleted. Drop it from the store and go back to the list. |
| `CIRCLE_LIMIT_REACHED` | 409 | You’re in as many circles as you can be. Leave one to start or join another. | Circles: show it (20 circles per person). |
| `INVITE_INVALID` | 404 | This code is wrong or has expired. Codes last 7 days. Ask for a fresh one. | Invites: the code is unknown, mistyped, expired or revoked (one answer for all). Show the join screen's "That code didn't work" state. |
| `CIRCLE_FULL` | 409 | This circle is full. Ask the owner to make room, or start your own circle. | Invites: show `circles/join/full`. |
| `MEMBER_NOT_FOUND` | 404 | That person isn’t in this circle any more. | Members: refresh the circle (someone else already removed them, or they left). |
| `CIRCLE_OWNER_PROTECTED` | 403 | The circle’s owner can’t be removed or made an admin. If they leave, the oldest admin takes over. | Members: hide remove and badge actions on the owner; on this answer, refresh the circle. |
| `TESTIMONY_NOT_FOUND` | 404 | That testimony isn’t on the wall any more. | Testimonies (4.10): deleted or hidden. Drop it locally. |
| `TESTIMONY_LOCKED` | 409 | This testimony is being reviewed, so it can’t be changed right now. | Testimonies: sharing again over one that is hidden or reported. Show the message; keep the local text. |
| `REQUEST_NOT_FOUND` | 404 | That prayer request isn’t on the board any more. | Requests (4.10): deleted or hidden. Drop it locally. |
| `REQUEST_AUTHOR_ONLY` | 403 | Only the person who asked can mark it answered. | Requests: show "Mark answered" on your own requests only. |
| `REMOVE_NOT_ALLOWED` | 403 | Only the person who shared it, or the circle’s owner or admins, can remove it. | Testimonies and requests: show "Remove" only on your own, or to owners and admins. |
| `NOT_FOR_YOURSELF` | 400 | You can’t nudge or stand in the gap for yourself. | Nudges and gaps (4.11): a bug; never offer it on your own row. |
| `MEMBER_NOT_DOER` | 409 | They’re cheering the circle on, not doing the challenge, so there’s nothing to cover. | Nudges and gaps: hide the buttons on supporters (already the case); refresh the circle. |
| `MEMBER_ALREADY_DONE` | 409 | They’re already done today. Praise God! | Nudges and gaps: refresh the circle. For a gap, drop the pending cover. |
| `MEMBER_ALREADY_COVERED` | 409 | Someone has already stood in the gap for them today. | Nudges and gaps: refresh the circle; drop the pending cover. |
| `NUDGE_ALREADY_SENT` | 409 | You’ve already nudged them today. You can nudge again tomorrow. | Nudges: mark them nudged (refresh the circle). |
| `SESSION_NOT_FOUND` | 404 | We haven’t received that prayer time yet. Please try again in a moment. | Gaps: push the session through sync, then retry with the same key. |
| `SESSION_NOT_FINISHED` | 409 | Finish your prayer time first, then stand in the gap. | Gaps: only send after "Amen" (and after pushing the finished session). |
| `SESSION_NOT_TODAY` | 409 | Only a prayer time from today can stand in the gap. | Gaps: the session is from before your midnight; drop the pending cover. |
| `SESSION_ALREADY_USED` | 409 | That prayer time already stood in the gap for someone. Pray again to cover someone else. | Gaps: drop the pending cover. |
| `GAP_LIMIT_REACHED` | 409 | You’ve stood in the gap as often as this circle allows this week. Thank you for carrying them. | Gaps: show it; refresh the circle (`gaps.leftThisWeek` is 0). |
| `CANNOT_REPORT_OWN` | 400 | You can’t report yourself or something you shared. | Reports (4.12): a bug; never offer "Report" on your own items, your own row or a circle you own. |
| `TRANSLATION_NOT_FOUND` | 404 | That Bible translation isn’t available. | Bible (4.13): drop it from the picker and fall back to KJV. |
| `CHAPTER_NOT_FOUND` | 404 | That chapter isn’t in this translation. | Bible: show it and offer KJV (e.g. Genesis in a New Testament only translation). |
| `BIBLE_UNAVAILABLE` | 503 | This translation can’t be loaded right now. Please try again, or read the KJV. | Bible: show it with a retry and a "Read KJV" button. Don't sign out. |
| `WORD_NOT_AVAILABLE` | 404 | Today’s verse isn’t ready yet. Please check back soon. | Word of the day (4.14): no approved verse on the server; show the bundled pick, no error. |
| `WORD_DATE_OUT_OF_RANGE` | 400 | Ask for yesterday’s, today’s or tomorrow’s verse. | Word of the day: a bug or a wrong phone clock; ask for today without `date`. |
| `VERSE_NOT_FOUND` | 404 | We couldn’t find that verse. | Word of the day feedback: the verse was never your word; drop the feedback. |
| `RATE_LIMITED` | 429 | Too many tries. Please wait a moment and try again. | Wait for `Retry-After` seconds. For sync, don't show it: just wait. |
| `TOO_MANY_ATTEMPTS` | 429 | Too many tries. Please wait N minute(s) and try again, or reset your password. (base: "Too many tries. Please wait a few minutes and try again.") | Show it and disable submit for a while. |
| `MAINTENANCE` | 503 | Lamb is getting a trim. We’ll be back shortly. (or staff text) | Show the maintenance screen. Keep the tokens. |
| `AUTH_UNAVAILABLE` | 503 | We can’t reach your account right now. Please try again in a moment. | Retry with backoff. **Never sign out.** |
| `SERVER_BUSY` | 503 | Lamba is busy right now. Please try again in a moment. | Any route, under load (block 6.4). Has `Retry-After`. Nothing was done: retry after it with backoff (same `Idempotency-Key`, same outbox batch). **Never sign out.** |
| `SYNC_LIMIT_REACHED` | per change | You’ve saved as many of these as Lamba can keep. Delete some old ones to save new ones. | Sync (7.4): a new prayer point or session over the per-user cap. |
| `SIGN_IN_METHOD_UNAVAILABLE` | 503 | Signing in with Google isn’t available right now. Please use your email and password. (Apple variant; a different text when confirming a change) | Show it and suggest email. |
| `UNHEALTHY` | 503 | The service isn’t ready yet. | Health check only. |
| `INTERNAL` | 500 | Something went wrong on our side. Please try again. | Show it and allow a retry. |

---

## 6. Emails and deep links

Links are built in `src/mail/mail.links.ts`:

| Email | App link | Web link (only if the server sets `APP_WEB_URL`) | Valid |
| --- | --- | --- | --- |
| Verify email (after sign-up, resend, email change) | `lambapp://verify-email?token=<token>` | `<APP_WEB_URL>/verify-email?token=<token>` | 24 hours, once. Only the newest link works. |
| Reset password | `lambapp://reset-password?token=<token>` | `<APP_WEB_URL>/reset-password?token=<token>` | 1 hour, once |

- The scheme comes from `APP_DEEP_LINK` (default `lambapp://`, which matches `"scheme": "lambapp"` in `app.json`).
- The token is URL-encoded base64url (43 characters).
- When a web link exists, the email button uses it, and the `lambapp://` link is shown as a fallback.

The app needs to:

- **verify-email**:
  1. Read `token`.
  2. Call `POST /v1/auth/verify-email { token }`. This works signed in or out.
  3. On 200, if a user is signed in, replace the stored user with `data.user`.
  4. On `LINK_INVALID`, offer "Send a new link" (needs to be signed in).
  - The route must open whether or not the user is signed in.
- **reset-password**:
  1. Read `token`.
  2. Show the new-password form (Figma 1.11).
  3. Call `POST /v1/auth/reset-password { token, password }`.
  4. On 200, clear local tokens, because every session has ended, and go to sign-in.
  5. On `WEAK_PASSWORD`, keep the form open: the link still works.
  6. On `LINK_INVALID`, go back to forgot password.

Other emails have no links and need nothing from the app: welcome, email changed (to the old address), password changed, account deleted, and "how you sign in" (forgot password on a Google- or Apple-only account).

---

## 7. Sync

Sync moves the user's progress between the phone and the server: done days, grace days, milestones, chapters read, Bible position, highlights, bookmarks, sermon progress and notes, reading plans, inbox read state, preferences, prayer points and prayer sessions. Both routes need auth, and the 503 / 401 rules in sections 2 and 3 apply to them as to every route.

### 7.1 Concepts

- **Every piece of data is its own row**, and sync moves rows as changes: `{ "type": "highlight", "op": "upsert" | "delete", "data": { … } }`. `data` uses the app's own field names and values (`"prayer"`, `"tint-green"`, `at`, `done`), plus a few fields sync needs (7.5).
- **Push** sends what changed on the phone. **Pull** fetches what changed on the server since the phone last asked. They are separate calls: a push never returns rows.
- **`rev` is the pull cursor.** Every row the server stores gets a new `rev` (a number that only grows) each time it changes. The phone keeps the highest `rev` it has pulled and asks for everything after it. `rev` is a BIGINT sent as a string (`"18342"`): store it as a string. Times are never used as the cursor.
- **The server is the merge point.** Phones don't merge with each other. Each phone pushes its own edits; the server merges each one into its row with that type's rule (latest `updatedAt` / `at` wins, add-only, …, see 7.5); every phone then pulls the result and takes it as the truth for that row (unless it still has an unsent edit for it, 7.9).
- **Each change is accepted or refused on its own.** A refused change is listed in `rejected[]` with a reason and changes nothing; the rest of the push still applies. "Accepted" includes "already there, nothing to do", so **pushing the same changes twice is harmless**: a retry after a lost response never duplicates anything or moves `rev`.
- **Tombstones.** Deleting a highlight, bookmark, prayer point or sermon note is a change too (`op: "delete"`). The server keeps the deleted row as a tombstone, so an older edit from another phone can't bring it back (a newer one can). Pull returns tombstones as `op: "delete"`; the phone removes the row locally. The server purges tombstones 90 days after it stored them; a phone that hasn't pulled for that long is told to start again (`resync`, 7.3).
- **Times come from the phone** and must be real ISO 8601 times with a zone (`"2026-12-13T07:30:00.000Z"`). Days are local calendar days, `"YYYY-MM-DD"`, as the app's `dayKey()` makes them.

### 7.2 `POST /sync/push`

Auth required. 60 a minute per user. Body up to **2 MB** and at most **500 changes**.

Headers: `Authorization`, `Content-Type: application/json`, and `X-Sync-Import: initial` only for the first sign-in upload (7.8). The access token is checked before the body is read, so a push with an expired token gets `401 SESSION_EXPIRED` straight away: refresh and resend.

```json
{
  "changes": [
    { "type": "dayTrack", "op": "upsert", "data": { "localDate": "2026-12-13", "track": "bible", "doneAt": "2026-12-13T07:30:00.000Z" } },
    { "type": "highlight", "op": "upsert", "data": { "book": "JHN", "chapter": 3, "verse": 16, "color": "tint-green", "at": "2026-12-13T07:31:00.000Z" } },
    { "type": "dayTrack", "op": "upsert", "data": { "localDate": "2026-12-01", "track": "bible" } }
  ]
}
```

**200:**

```json
{ "data": {
    "applied": 2,
    "rejected": [
      { "index": 2, "type": "dayTrack", "id": "2026-12-01:bible", "reason": "DATE_TOO_OLD",
        "message": "That day is too far back to change now." }
    ],
    "rev": "18342",
    "streak": { "today": "2026-12-13", "current": 12, "todayFull": true, "graceDaysLeft": 1 } } }
```

- `applied`: changes accepted, including ones that were already there.
- `rejected[]`, sorted by `index`:
  - `index`: the change's position in `changes`, from 0;
  - `type`: its `type`, or `null` if it had none;
  - `id`: which row, when it could be read (the formats are in 7.9; `null` when the change failed its schema);
  - `reason`: a code (7.4);
  - `message`: friendly text. For `VALIDATION_FAILED` it is the first problem, e.g. `"Please use a date like 2026-12-13."`, `"That book isn’t known."`, `"That chapter isn’t in this book."`, `"That id isn’t valid."`, `"Please keep it under 2000 characters."`, `"Please write the prayer point."`, `"Send readAt or dismissedAt."`, otherwise `"Some details are missing or not quite right."`.
- `rev`: the highest `rev` among this user's rows after the push. **It is not a pull cursor.** Other phones' rows between your cursor and it would be skipped. Keep pulling from your own cursor.
- `streak`: the server's streak after the push, for the user's today in the account's time zone: `today`, `current` (covered days in a row ending today or yesterday), `todayFull` (every track in the plan done today), `graceDaysLeft` (this calendar month). Use it to correct the number on Today.

**Errors for the whole push** (nothing in it was applied):

| Status | Code | When |
| --- | --- | --- |
| 400 | `VALIDATION_FAILED` | `"Please send a list of changes."` (`changes` missing or not a list), `"Please send at most 500 changes at a time."`, `"X-Sync-Import must be \"initial\" (or left out)."` |
| 400 | `BAD_REQUEST` | The JSON doesn't parse. |
| 401 | `UNAUTHORIZED` / `SESSION_EXPIRED` | As everywhere (section 3). |
| 409 | `IMPORT_ALREADY_DONE` / `IMPORT_WINDOW_CLOSED` | First sign-in upload only (7.8). |
| 413 | `PAYLOAD_TOO_LARGE` | Body over 2 MB. Split the batch. |
| 429 | `RATE_LIMITED` | Wait `Retry-After`. |
| 500 | `INTERNAL` | Nothing was saved. Retry the same push later. |
| 503 | `MAINTENANCE` / `AUTH_UNAVAILABLE` | As everywhere. Keep the outbox, retry later. |
| 503 | `SERVER_BUSY` | The server is overloaded, or another of the user's devices held the sync lock for over 5 s. Nothing was applied. Keep the batch as it is and retry after `Retry-After`, with growing backoff and jitter. |

### 7.3 `GET /sync/pull`

Auth required. 120 a minute per user.

| Query | Default | Notes |
| --- | --- | --- |
| `since` | `0` | The last `rev` the phone has (digits only). `0` means everything. Bad value: `400 VALIDATION_FAILED` `"since must be a rev number."` |
| `limit` | `1000` | 1 to 1000 rows per page. |
| `full` | (absent) | Exactly `1`. Send it on **every page after the first** of a pull that started at `since=0` (see `resync` below). Any other value is `400 VALIDATION_FAILED` `"full must be 1 (or left out)."` |

**200:**

```json
{ "data": {
    "changes": [
      { "type": "highlight", "op": "delete", "rev": "18201",
        "data": { "book": "JHN", "chapter": 3, "verse": 16, "at": "2026-12-13T08:00:00.000Z" } },
      { "type": "dayTrack", "op": "upsert", "rev": "18342",
        "data": { "id": "5f0c…", "localDate": "2026-12-13", "track": "prayer", "doneAt": "2026-12-13T07:45:00.000Z" } }
    ],
    "rev": "18342",
    "hasMore": false } }
```

- `changes`: this user's rows changed after `since`, in `rev` order, in the same `{ type, op, data }` shape a push sends (plus `rev`). Each row appears once, in its current state.
- `rev`: send it as `since` next time. It is the last change's `rev`, or `since` when there were none. On the last page it can be higher than the last change's `rev`; always use the returned value.
- `hasMore: true`: pull again straight away with `since = rev`.
- A private row (point, session, sermon note) the server can't decrypt is left out of the pull and the cursor still moves past it. The phone keeps its own copy; its next edit fixes the server's.

**`resync: true`.** When `since` is below deletes the server has already purged, the answer is:

```json
{ "data": { "changes": [], "rev": "0", "hasMore": true, "resync": true } }
```

The phone may have missed deletes. It is not an error. The procedure:

1. Keep the outbox (unsent local changes) as it is.
2. Throw the cursor away.
3. Pull `since=0` (no `full`).
4. Pull the next pages with `since=<rev>&full=1` while `hasMore` is true. Without `full=1` each of those pages would be answered with `resync` again.
5. Apply every row as usual (7.9), keeping track of which rows the pull returned.
6. When `hasMore` is false, delete every local synced row the full pull did not return, **except** rows with unsent changes in the outbox.
7. Save the last `rev` as the cursor.

A fresh install (or a first sign-in on this phone) runs steps 3 to 5 and 7 too: `since=0` first, then `full=1` on later pages. An app that ignored `resync` would read `rev: "0", hasMore: true` and just download everything again, which is safe but leaves deleted rows behind.

### 7.4 What to do with each rejection

"Final" means the same change will be refused again: drop it from the outbox. "Retry" means keep it and send it again later. Messages are in section 5.

| `reason` | Types | Meaning | App |
| --- | --- | --- | --- |
| `VALIDATION_FAILED` | any | The change doesn't match its schema, or has no `type`. | Final. A bug: log `message` and the change (never private text). |
| `UNKNOWN_CHANGE_TYPE` | any | The server doesn't know this `type`. | Final. Log it. |
| `DATE_TOO_OLD` | `dayTrack`, `graceDay`, `prayerSession` | More than 3 days before the user's today (`dayTrack`, `graceDay`); before 2020-01-01 (`prayerSession`, or anything in the first upload). | Final. Remove the local tick / grace day so the phone agrees with the server. |
| `DATE_IN_FUTURE` | same | After the user's today + 1. | Final. The phone's date or zone is wrong. |
| `GRACE_DAY_LIMIT` | `graceDay` | That month already has 2 grace days (7.6). | Final. Remove the local grace day. |
| `PRAYER_NEEDS_SESSION` | `dayTrack` (`prayer`) | No finished session has ticked that day. | Final. Push the session; it ticks the day. |
| `ID_TAKEN` | `dayTrack`, `graceDay` | The optional `id` belongs to another row. | Resend without `id`. |
| `UNKNOWN_SERMON` | `sermonProgress`, `sermonNote` | The sermon id isn't on the server. | Final. |
| `UNKNOWN_PLAN` | `planProgress` | The plan id isn't on the server. | Final. Log it. |
| `UNKNOWN_INBOX_ITEM` | `inboxItem` | Not an item the server made for this user. | Final. |
| `CLOCK_AHEAD` | any with a time | A time in the change is more than 5 minutes after the server's now. | Retry after re-stamping (7.6). |
| `KEY_UNAVAILABLE` | `prayerPoint`, `prayerSession`, `sermonNote` | The server can't use the user's encryption key right now. | Retry later, with backoff. |
| `SYNC_LIMIT_REACHED` | `prayerPoint`, `prayerSession` | A **new** row over the per-user cap: 3,000 prayer points, 10,000 prayer sessions (deleted ones count). Updates and deletes of existing rows still work. | Final. Drop it from the outbox and show the message once. |

### 7.5 Change types

Required fields have no `?`. The pull returns the same shape; differences are noted. Every type is `op: "upsert"` only, except the four with `op: "delete"`.

**`dayTrack`**: a track done on a day (`progress.done`). Add-only: one row per day and track, never removed.

```json
{ "type": "dayTrack", "op": "upsert", "data": { "localDate": "2026-12-13", "track": "bible", "doneAt": "2026-12-13T07:30:00.000Z" } }
```

`track` is `bible | prayer | sermons`. `doneAt?` defaults to the push time. `id?` (1 to 64 of `A-Za-z0-9_-`) is optional: leave it out. New rows must be inside the date window; `prayer` needs a session (7.6). Pull adds `id` and `doneAt`.

**`graceDay`**: a missed day covered by a grace day (`progress.graceUsed`). Add-only.

```json
{ "type": "graceDay", "op": "upsert", "data": { "localDate": "2026-12-12" } }
```

`localDate` is the day covered (yesterday when spent). Date window and monthly limit (7.6). `id?` as for `dayTrack`. Pull adds `id`.

**`milestone`**: a milestone screen already shown (`milestones.shown`). Add-only.

```json
{ "type": "milestone", "op": "upsert", "data": { "days": 7, "seenAt": "2026-12-13T07:32:00.000Z" } }
```

`days` is `7 | 30 | 100`. `seenAt?` defaults to the push time.

**`chapterRead`**: a chapter marked read (`bible.read`). Add-only: never unread. Reading again only moves `firstReadAt` earlier or `lastReadAt` later.

```json
{ "type": "chapterRead", "op": "upsert", "data": { "book": "JHN", "chapter": 3, "lastReadAt": "2026-12-13T07:30:00.000Z" } }
```

`book` is a USFM code, `chapter` must exist in that book. `firstReadAt?` and `lastReadAt?` each default to the other, then to the push time. Pull returns both.

**`biblePosition`**: where "Continue reading" opens (`bible.current`). One row per user; latest `updatedAt` wins.

```json
{ "type": "biblePosition", "op": "upsert", "data": { "book": "GEN", "chapter": 3, "updatedAt": "2026-12-13T07:29:00.000Z" } }
```

**New:** `updatedAt` (the app's `current` has none).

**`highlight`**: a coloured verse (`bible.highlights`). One row per verse; latest `at` wins; delete leaves a tombstone; on a tie the delete wins.

```json
{ "type": "highlight", "op": "upsert", "data": { "book": "JHN", "chapter": 3, "verse": 16, "color": "tint-green", "at": "2026-12-13T07:31:00.000Z" } }
{ "type": "highlight", "op": "delete", "data": { "book": "JHN", "chapter": 3, "verse": 16, "at": "2026-12-13T08:00:00.000Z" } }
```

`color` is `tint-prayer | tint-green | tint-bible | tint-sermon`. `verse` is 1 to 176. For a delete, `at` is when it was removed. **New:** the delete itself (the app just filters the highlight out today).

**`bookmark`**: a bookmarked verse (`bible.bookmarks`). Same rule as `highlight`, no colour.

```json
{ "type": "bookmark", "op": "upsert", "data": { "book": "PSA", "chapter": 23, "verse": 1, "at": "2026-12-13T07:33:00.000Z" } }
{ "type": "bookmark", "op": "delete", "data": { "book": "PSA", "chapter": 23, "verse": 1, "at": "2026-12-13T08:01:00.000Z" } }
```

**`sermonProgress`**: how far into a sermon (`sermons.watched`, `sermons.positions`). Per sermon: latest `updatedAt` wins `positionSec`; `watchedAt` is add-only (the earliest is kept, never cleared).

```json
{ "type": "sermonProgress", "op": "upsert", "data": { "sermonId": "a-4A2-g0uk8", "watchedAt": "2026-12-12T19:00:00.000Z", "positionSec": 1312, "updatedAt": "2026-12-13T07:40:00.000Z" } }
```

`positionSec?` is 0 to 86400, whole seconds. `watchedAt?` may be `null`. The sermon must exist on the server. **New:** `updatedAt` per sermon. Pull returns all four fields (`watchedAt: null` when not watched).

**`planProgress`**: a reading plan (`plans.started[planId]` plus `plans.activeId`). Per plan, latest `updatedAt` wins the **whole row**, so restarting a plan or un-ticking a day does sync. Leaving a plan is a delete that leaves a tombstone, as for highlights: an older tick from another phone can't bring the plan back, a newer `start` or `restart` does, and on a tie the delete wins.

```json
{ "type": "planProgress", "op": "upsert", "data": { "planId": "gospels-30", "startedAt": "2026-12-02T08:00:00.000Z", "done": [1, 2, 3], "active": true, "updatedAt": "2026-12-13T07:35:00.000Z" } }
{ "type": "planProgress", "op": "delete", "data": { "planId": "gospels-30", "updatedAt": "2026-12-14T08:00:00.000Z" } }
```

`done` holds day numbers 1 to 366, at most 366 (stored sorted, no repeats). **`active` defaults to `false` if left out**: always send it. The plan must be one of the server's (`GET /v1/plans`; a plan staff hide later still takes progress). A delete for a plan this account never synced is accepted too. Pull sends a left plan as the same delete. **New:** `active`, `updatedAt`, `op: "delete"`.

**`inboxItem`**: read or dismissed state of an item the server made (`inbox.readIds`, `inbox.dismissedIds`). Add-only per field; the earliest time is kept.

```json
{ "type": "inboxItem", "op": "upsert", "data": { "id": "srv-1", "readAt": "2026-12-13T07:36:00.000Z" } }
```

Send `readAt`, `dismissedAt`, or both. Phones can't create items: the server makes them (section 4.8), including a milestone's badge in the same push as the `milestone` change (id `srv-milestone-<days>-<userId>`, once). Pull returns the whole item in the section 4.8 shape plus `readAt` and `dismissedAt`: `{ id, title, body, href, icon?, avatar?, kind?, createdAt, read, readAt, dismissedAt }` (`createdAt` is an ISO time, not the app's `minutesAgo`). Dismissed items come in pulls too (with `dismissedAt`). A batched item ("Mummy and 2 others…") can come again with a new title and `readAt: null`: the server's state wins.

**`preferences`**: the user's settings, one row. Latest `updatedAt` wins the **whole change**: an older change never overwrites a newer one, even for a different field. Only the fields sent are changed.

```json
{ "type": "preferences", "op": "upsert", "data": {
    "tracks": ["bible", "prayer"], "quietTime": "morning",
    "theme": "system", "avatar": "lamb",
    "notifications": { "dailyReminder": true, "streakAlerts": true, "circleActivity": false },
    "wearing": ["crown"],
    "prayerSettings": { "minutes": 15, "splitRounds": false, "gentleBell": true, "keepScreenOn": true },
    "askedNotifications": true, "offeredWidget": false,
    "updatedAt": "2026-12-13T07:20:00.000Z" } }
```

- `tracks`: the daily plan the streak counts, up to 3, from `bible | prayer | sermons`.
- `quietTime`: `morning | afternoon | evening`. `theme`: `system | light | dark`. `avatar`: `lamb | initials`.
- `wearing`: up to 3 ids (`^[a-z0-9-]{1,40}$`).
- `prayerSettings.minutes`: 1 to 1440 (24 hours), the same limit as a prayer session.
- `notifications.church?` exists on the server but not in the app; leave it out.
- `personalWordOptIn?` (block 6.3): the personal word of the day; default `true`. Off → everyone's shared verse, no reason. Add it to settings (section 1, "Word of the day") and send it with the other fields.
- `notifications.announcements?` (block 5.6): "News from Lamba", staff campaigns. Default `true`. Add it to the app's settings (section 1, "News from Lamba") and send it with the other switches.
- **New:** `updatedAt`, one stamp for all of these stores. Because the whole change wins or loses, **send every field each time**, not only the one that changed.
- A new account's server defaults carry `updatedAt` = 1970, so the phone's first push always wins. Pull returns every field, including `notifications.church`, `notifications.announcements` and `personalWordOptIn`.

**`prayerPoint`** (private: text is encrypted on the server): a prayer point (`prayer.points`). Per point, latest `updatedAt` wins the whole point, verses included; delete leaves a tombstone; on a tie the delete wins.

```json
{ "type": "prayerPoint", "op": "upsert", "data": {
    "id": "1734076800000", "text": "Wisdom for my new job",
    "verses": [ { "ref": "James 1:5", "suggested": true } ],
    "createdAt": "2026-12-13T07:00:00.000Z", "answeredAt": null, "testimony": null,
    "updatedAt": "2026-12-13T07:00:00.000Z" } }
{ "type": "prayerPoint", "op": "delete", "data": { "id": "1734076800000", "updatedAt": "2026-12-13T09:00:00.000Z" } }
```

- `id`: the app's id (1 to 64 of `A-Za-z0-9_-`; `String(Date.now())` and `p1` are fine). Ids only need to be unique among this user's points.
- `text`: 1 to 2000 characters, not blank. `testimony?`: up to 5000, may be `null`. `answeredAt?` may be `null`. `createdAt?` defaults to the first `updatedAt`.
- `verses`: up to 20, each `{ ref, suggested }`, `ref` as the app's display text. A reference the server can't read is dropped and the point kept. References come back in the app's tidy form (`"phil 4:6-7"` returns as `"Philippians 4:6–7"`, en dash).
- Pull leaves `answeredAt` and `testimony` out when empty, as the app's type does, and always includes `createdAt`.
- **New:** `updatedAt`, stamped on every edit (add, answer, reopen, remove a verse) and on delete.

**`prayerSession`** (private: the note is encrypted): a prayer session (`prayer.sessions`). Written once. The only later change taken is finishing an unfinished session. No delete.

```json
{ "type": "prayerSession", "op": "upsert", "data": {
    "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7", "date": "2026-12-13",
    "minutes": 15, "points": 2, "note": "Be still",
    "pointIds": ["1734076800000", "p2"],
    "startedAt": "2026-12-13T07:15:00.000Z", "finishedAt": "2026-12-13T07:30:00.000Z" } }
```

- `minutes` 0 to 1440, `points` 0 to 1000 (how many points were on the list), `note` up to 5000 (default `""`).
- `pointIds?`: up to 200; only ids of points the server already has are kept (push points first). Order isn't kept.
- `startedAt?` defaults to `minutes` before `finishedAt`.
- `finishedAt` is **required**: the moment "Amen" was tapped, or `null` for a session still going. A finished session ticks Prayer (7.6).
- `date` must not be after today + 1 or before 2020-01-01.
- **New:** `id` (make a UUID), `finishedAt`, `startedAt`.

**`sermonNote`** (private: all three fields are encrypted): notes on a sermon (`sermons.notes[sermonId]`). Per sermon, latest `updatedAt` wins the whole note; delete leaves a tombstone; on a tie the delete wins.

```json
{ "type": "sermonNote", "op": "upsert", "data": {
    "sermonId": "a-4A2-g0uk8", "stoodOut": "God keeps his promises", "verses": ["Hebrews 11:1"],
    "action": "Pray before work", "updatedAt": "2026-12-13T07:50:00.000Z" } }
{ "type": "sermonNote", "op": "delete", "data": { "sermonId": "a-4A2-g0uk8", "updatedAt": "2026-12-13T09:10:00.000Z" } }
```

`stoodOut` and `action` up to 5000 each (default `""`); `verses` free text, at most 30 of up to 100 characters. The sermon must exist. Pull returns `""` / `[]` for empty fields. The app never deletes a note today (it saves empty fields); the delete is there for when it does.

### 7.6 Rules the app must follow

- **Prayer is ticked by a finished session.** Only "Amen" on the prayer timer ticks Prayer in the app, and the server enforces the same: a `prayerSession` with `finishedAt` set creates the `dayTrack` for `prayer` on its `date`. So push the session, and **don't push a `dayTrack` for `prayer`** (outside the first upload). A pushed prayer `dayTrack` is accepted only if the session already ticked that day, otherwise `PRAYER_NEEDS_SESSION`. A session saved with `finishedAt: null` ticks nothing until it is finished. A session for a day more than 3 days back is saved (it is the user's journal) but ticks nothing.
- **Date window.** A new `dayTrack`, `graceDay` or session tick is accepted for days from **today − 3 to today + 1**, where today is the user's local day in the **account's** time zone (`timezone` on the account, not the phone's). Earlier is `DATE_TOO_OLD`, later is `DATE_IN_FUTURE`. A row that is already on the server is always accepted, so retries never fail. A phone offline for more than 3 days loses the ticks older than that: push soon after reconnecting.
- **`CLOCK_AHEAD`.** Any time in a change more than 5 minutes after the server's clock refuses the whole change. Keep it. Work out the server's time from the `Date` header of any response (keep `offset = Date.parse(header) − Date.now()`), re-stamp the change's times (`updatedAt`, `at`, `finishedAt`, …) with `Date.now() + offset`, and push it again. For the optional times of add-only types (`doneAt`, `seenAt`, `firstReadAt`, `lastReadAt`) you can instead leave them out: the server uses the push time. Suggest turning on automatic date and time.
- **`KEY_UNAVAILABLE`.** A server-side problem with the user's encryption key: private changes are refused one by one, the rest of the push is applied. Keep them and retry later with backoff. Nothing for the user to do.
- **Grace days.** At most 2 per calendar month, counted as the app counts them: a grace day covering day D is spent on D + 1, and is allowed when fewer than 2 grace days cover days in the month of D + 1 (so on 1 January the app can cover 31 December even if December has two). A day already covered is always accepted. The date window applies too. **Pull before running the missed-day check on Today** (`src/app/(tabs)/index.tsx`): otherwise a phone that hasn't seen another phone's ticks may spend a grace day on a day that was actually done.
- **Done day = every track in the plan.** A day is full only when every track in `preferences.tracks` has a `dayTrack`; one track out of three is not enough, and an empty plan never makes a full day. The server uses its stored plan for every day, as the app uses its current plan, so push `preferences` as soon as the plan changes.
- **Rows are matched by their key**, not by local ids: a verse for highlights and bookmarks, a day and track for `dayTrack`, a sermon id, a plan id (7.9 lists them).

### 7.7 What doesn't sync

- **Undoing a tick.** `dayTrack` and `graceDay` are add-only. `toggleDone` un-ticks stay on the phone and come back with the next full pull.
- **Unreading a chapter.** `chapterRead` is add-only. `unmarkRead` (the undo toast in the chapter screen) can't be sent, so wait for the toast to go before queueing the `chapterRead`.
- **Recent lists:** `bible.recent`, `bible.lastRead`, `sermons.recent`, `sermons.lastWatched`.
- **Large text:** `bible.largeText` is a per-phone setting.
- **Inbox items** themselves (only the server makes them), and circles (Phase 4).
- **Prayer sessions** can't be edited or deleted once finished; a finished session's day never changes.

### 7.8 First sign-in upload

Users already have history on the phone (AsyncStorage). The first time they sign in after the update, the app uploads it once. It is an ordinary push with the header `X-Sync-Import: initial`, which changes two rules for that push:

- days from **2020-01-01** to today + 1 are accepted for `dayTrack`, `graceDay` and session ticks (no 3-day limit); the grace-day monthly limit still applies;
- a `dayTrack` for `prayer` is accepted without a session (older app versions have ticks with no sessions).

**Steps:**

1. Run it after a successful sign-in or sign-up, when this phone's persisted `migratedLocalData` flag isn't set.
2. **If there's no local history, skip it**: set `migratedLocalData` and go straight to a full pull. (An empty upload doesn't use anything up, but it is a wasted request.)
3. Turn the stores into changes, in this order:
   - `preferences` first;
   - prayer points before the sessions that list them;
   - dated items (`dayTrack`, `graceDay`, `prayerSession`) **oldest first**;
   - everything else (chapters, position, highlights, bookmarks, plans, sermon progress and notes, milestones) in any order;
   - no `inboxItem`.
4. Split into **batches of at most 500** and send them **one after another** (not in parallel), each with `X-Sync-Import: initial`. Handle each answer's `rejected[]` as usual (7.4).
5. After the last batch, set `migratedLocalData` (persisted), then pull from `since=0` (7.3).

**Windows:**

- **1 hour.** The first import push with at least one change opens the upload for 1 hour. More batches, retries of a batch, and a second phone uploading inside that hour all go through, and re-sending changes nothing. After the hour every import push is refused whole with `409 IMPORT_ALREADY_DONE`.
- **30 days.** The upload is only taken in the account's first 30 days (from `joinedAt`). Later, with no upload yet, the answer is `409 IMPORT_WINDOW_CLOSED`.

**On either 409:** nothing in that push was applied. Set `migratedLocalData`, then send that batch and the remaining ones again as **normal pushes** (no header). The normal rules then refuse days more than 3 days back (`DATE_TOO_OLD`) and prayer ticks without sessions (`PRAYER_NEEDS_SESSION`); drop those. Don't show the 409 message as an error.

If the app is killed half-way, resume with the batches not yet acknowledged; within the hour this is harmless, after it you get the 409 path. The `streak` in each answer is worked out over the whole history uploaded so far.

### 7.9 Suggested client sync loop

**Outbox.** A persisted list of changes not yet accepted, each with a key. Use the same key the server uses for `rejected[].id`, prefixed with the type:

| Type | Key |
| --- | --- |
| `dayTrack` | `localDate:track` (`2026-12-13:prayer`) |
| `graceDay` | `localDate` |
| `milestone` | `days` (`"7"`) |
| `chapterRead` | `BOOK.chapter` (`JHN.3`) |
| `biblePosition` | `biblePosition` |
| `highlight`, `bookmark` | `BOOK.chapter.verse` (`JHN.3.16`) |
| `sermonProgress`, `sermonNote` | `sermonId` |
| `planProgress` | `planId` |
| `inboxItem`, `prayerPoint`, `prayerSession` | `id` |
| `preferences` | `preferences` |

A new change for a key replaces the queued one (newest wins; for add-only types, keeping one is enough). Exception: keep a prayer session ahead of anything else for that day.

**When to sync.** One `sync()` does push, then pull. Run it:

- on start-up, once stores are hydrated and tokens loaded (before Today's missed-day check);
- when the app comes to the foreground;
- a couple of seconds after a local change (debounce, so sermon positions and fast edits go in one push);
- when the network comes back (`src/hooks/useIsOnline.ts`);
- after the first sign-in upload;
- later, when a push notification says something changed (Phase 4).

**Single-flight.** Only one `sync()` at a time, like the token refresh: a caller that finds one running waits on it, and if changes arrived meanwhile, one more run follows.

**Push step.**

- Take up to 500 of the oldest outbox entries and push them.
- On 200: remove the accepted ones and the final rejections (7.4) by `index`. Re-stamp and keep `CLOCK_AHEAD`. Keep `KEY_UNAVAILABLE` for a later run. Use `streak`. Repeat while the outbox has entries that aren't waiting.
- Remove an entry only if it wasn't replaced while the push was in flight (keep a version number per entry).

**Pull step.**

- `GET /sync/pull?since=<cursor>`, apply the page, save the returned `rev` as the cursor, and repeat while `hasMore`.
- Add `full=1` on later pages when the run started at `0`. Handle `resync` (7.3).

**Applying pulled changes.**

- For each change, in order: if the outbox holds an unsent change for the same key, skip it (the phone's edit goes up next and the server merges it; the pull after that brings the result).
- Otherwise write it into the store: `op: "upsert"` replaces the local row, `op: "delete"` removes it (highlight, bookmark, prayer point, sermon note).
- Applying a pulled change must **not** add it to the outbox.
- Save the cursor only after the page is applied.

**Failures.**

| Failure | What to do |
| --- | --- |
| Network error, timeout, `500` | Keep everything; retry with exponential backoff (e.g. 2 s doubling to 5 min, with jitter). The push is safe to repeat. |
| `429 RATE_LIMITED` | Wait `Retry-After` seconds. |
| `503 MAINTENANCE` | Maintenance screen (section 2); pause sync. |
| `503 AUTH_UNAVAILABLE` | Back off. **Never sign out.** |
| `503 SERVER_BUSY` | Wait `Retry-After`, then back off as for a network error (another device may hold the sync lock). **Never sign out.** |
| `401 SESSION_EXPIRED` | The client's single-flight refresh, then retry. |
| `413` | Split the batch. |
| `400 VALIDATION_FAILED` on the whole push | A bug (over 500 changes, or `changes` isn't a list). Log it. |

### 7.10 Store actions that queue a change

| Store action | Change |
| --- | --- |
| `markDone(id)` in `src/stores/progress.ts` (`bible`, `sermons`) | `dayTrack` |
| `spendGraceDay(key)` | `graceDay` |
| `markShown(days)` in `src/stores/milestones.ts` | `milestone` |
| `markAskedNotifications`, `markOfferedWidget`; `setPlan` in `src/stores/preferences.ts`; `setTheme`, `setAvatar`, `setNotification` in `src/stores/settings.ts`; `setWearing` in `src/stores/wardrobe.ts`; `saveSettings` in `src/stores/prayer.ts` | `preferences` (all fields) |
| `markRead` in `src/stores/bible.ts` | `chapterRead` (after the undo toast) |
| `open` in `src/stores/bible.ts` | `biblePosition` |
| `setHighlight` | `highlight` upsert, or delete when `color` is `null` |
| `toggleBookmark` | `bookmark` upsert or delete |
| `markWatched`, `savePosition` in `src/stores/sermons.ts` | `sermonProgress` |
| `saveNote` | `sermonNote` |
| `start`, `toggleDay`, `restart` in `src/stores/plans.ts` | `planProgress` (and the old active plan with `active: false`) |
| `leave` | `planProgress` delete (and the new active plan with `active: true`) |
| `addPoint`, `markAnswered`, `reopenPoint`, `removeVerse` in `src/stores/prayer.ts` | `prayerPoint` upsert |
| `removePoint` | `prayerPoint` delete |
| `addSession` (from `amen()`) | `prayerSession` with `finishedAt` |
| `markRead`, `dismiss`, `markAllRead`, `clearAll` in `src/stores/inbox.ts` | `inboxItem` (server `srv-…` ids only) |

### 7.11 Shared streak cases

The backend's streak code (`src/modules/sync/streak.ts`) is a port of the app's `src/lib/progress.ts`. Both are meant to be tested against the same file: `test/fixtures/streak-cases.json` in `lamba-mobile-app-backend` (version 2). Copy it into the app and run `progress.ts` against it; the expected values were produced by running the app's own `progress.ts`.

- `cases[]`: `input` is `{ plan, done, graceUsed, today, timeZone?, now? }`; `expected` is `{ streak, todayFull, todayCovered, graceDaysLeft, missedYesterday }`, which map to `streakLength`, `isDayComplete`, `keepsStreak`, `graceDaysLeft` and `missedYesterday`. Turn `today` into a local-midnight `Date`. When `timeZone` and `now` are given, run with `TZ` set to `timeZone` and `new Date(now)` as today.
- `graceDayChecks[]`: `{ graceUsed, date, allowed }`. The app's answer is `graceUsed.includes(date) || graceDaysLeft(graceUsed, date + 1 day) > 0`.

If either side changes a rule, change both and add a case, or the app's streak and the server's will disagree. The app has no test runner yet (`package.json` has no Jest).

---

## 8. Coming next

Phase 4: circles and push notifications. Not built yet; shapes will follow in a later handoff. Planned (from the backend build plan):

- ~~`Idempotency-Key` header on create routes~~ Built (section 2, "Idempotency"); no route uses it until circles.
- ~~Circles~~ built (section 4.9: create, list, detail, rename / change challenge, delete, per-circle switches). ~~Invites by code, member roles, remove and leave~~ built too (section 4.9, block 4.5). (Plans, challenges and leaving a plan are built: sections 4.6 and 7.5.)
- Circle boards read the same `dayTrack` rows sync writes: a member's Prayer counts when their own session ticks it. Stand in the gap needs a finished session id from today.
- ~~Nudges~~ built, with stand in the gap (section 4.11). ~~Testimonies, circle prayer requests~~ built (section 4.10; "I prayed for this" never ticks Prayer).
- ~~Push tokens~~ built (section 4.7). Per-circle switches built (4.9). ~~The push worker and server-made inbox items~~ built (section 4.8, `GET /me/inbox`); circle events start sending as their blocks land.

---

## Open questions

1. **Hosts.** The production and staging base URLs, and whether `APP_WEB_URL` (the https link page) will be set, are not in the code. Without it, email buttons are `lambapp://` links, which some mail clients (Gmail) drop. If it is set, who builds that page? Universal links / App Links would also need `associatedDomains` and `intentFilters`, which `app.json` doesn't have.
2. **Deep-link routes.** The backend link paths `verify-email` and `reset-password` are fixed, but in the app those names belong to screens in `(auth)` that are hidden while signed in. One of these has to happen: rename the existing screens, add handlers outside the `(auth)` group, or ask the backend to change the link paths.
3. **Lost refresh response.** If a refresh reaches the server but the response is lost, the old token is already spent. Retrying it counts as a replay and ends the session. There is no grace window. Is a forced sign-in in that case acceptable, or should the backend allow a short reuse window?
4. **App status when the API is down.** `docs/backend.md` asks for `/app-status` to stay up even during a full outage (a static file or CDN). The backend only covers a database or Redis outage, by serving a "never block" default. Nothing serves it if the API process itself is down.
5. **Design for confirming with Google or Apple.** The delete and email-change screens (Figma 8.10, 8.7) need a "Confirm with Google / Apple" state, replacing "Type DELETE". This is not designed yet.
6. **`playlistId`** in `GET /sermons` is `""` if the server's `YOUTUBE_PLAYLIST_ID` isn't set, which would break `PLAYLIST_URL` in `src/lib/sermons.ts`. Confirm it's set in every environment.
7. ~~**Apple text of `SOCIAL_EMAIL_UNVERIFIED`.**~~ Fixed: the Apple route now says "Apple" throughout.
8. ~~**Sample data on a fresh install.**~~ Decided: **remove the seeds** before sync ships (`seed()` in `src/stores/progress.ts`, `src/stores/bible.ts`, `src/stores/plans.ts`, the demo points `p1`/`p2` in `src/stores/prayer.ts`, the demo items in `src/data/notifications.json` and the demo circles in `src/data/circles.json`), and make `clearLocalData()` reset to empty. See the checklist in section 1.
9. ~~**Prayer length over 3 hours.**~~ Fixed: the server now accepts `prayerSettings.minutes` up to 1440 (24 hours), so the app's 6-hour preset syncs.
10. ~~**Leaving a plan.**~~ Done: `leave` sends a `planProgress` `delete` (`{ planId, updatedAt }`, section 7.5), and the plan doesn't come back on another phone.
11. ~~**Inbox ids.**~~ Decided: inbox read/dismiss syncs. In Phase 4 every inbox item the app shows comes from the server with a server id: the server makes milestone items when a `milestone` is pushed (same text as `claimMilestone`), and circle items come with circles. The bundled demo items go away, and pulled items will use the app's `InboxItem` shape. Done: section 4.8 and the "Inbox and push" checklist in section 1.
12. ~~**Plan id list.**~~ Done: the backend owns the reading plans (`GET /v1/plans`, section 4.6). Staff will edit plans in the admin panel later.
13. ~~**A hidden plan on a new phone.**~~ Done: `GET /v1/plans/mine` (signed in) returns every plan the user is on, hidden ones included (section 4.6 and the "Plans and challenges" checklist in section 1).
14. ~~**Evening board time.**~~ Decided: the server sends it at **23:00** on the member's own clock (end of day), after the app's 20:00 "streak ends tonight" alert. Change the circle setting's label from "Evening board summary · 9 PM" to "11 PM" (checklist in section 1, "Circle evening summary").
15. ~~**Word-of-the-day push time.**~~ Decided: push at 07:00 local for everyone. The app's own 06:00 local reminder stays as it is; the server's word-of-the-day push follows at 07:00 (checklist in section 1, "Word of the day", and section 4.8).
