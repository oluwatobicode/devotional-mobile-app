# Onboarding & sign-up — build plan

Figma section **1 · Onboarding & sign-up** (12 screens). Work through the phases in
order: each one uses what the one before it built. When you finish a step, ask
Claude to check that file before moving on.

**Ground rules for every file**

- Screens go in `src/app/…` and export **one default** component.
- Components, data, stores and helpers go **outside** `src/app/`.
- Style with `className` and the theme tokens only (`bg-bg-app`, `text-text-primary`,
  `p-xl`…). The token list is in [tailwind.config.js](../tailwind.config.js) and
  [src/theme/colors.js](../src/theme/colors.js).
- Text styles: put font, size and colour on the `<Text>`, never on the `View`/`Pressable`
  around it (React Native does not pass text styles down to children).
- Data is local for now (JSON files and fake API functions). Later, only the files in
  `src/lib/api/` change to call the real API; screens stay the same.

**Already done for you:** fonts, theme, Lamb/logo/wave SVGs in `assets/`,
`@hookform/resolvers` installed, and a "Coming soon" placeholder on every route that is
not part of onboarding.

---

## The flow

```
Welcome ──Get started──► Name ──► What to grow ──► Quiet time ──► Create account
   │                                                                │   │   │
   └──I already have an account──► Sign in                         Apple Google Email
                                     │  └─Forgot password?                       │
                                     │      ► Forgot password ► Check your email  ▼
                                     │        (► Set a new password ► Sign in)  Create account with email
                                     ▼                                           ▼
                                  (tabs) Today  ◄──────────── Continue ──── Verify your email
```

| Figma frame                   | File                                    | Progress bar                        |
| ----------------------------- | --------------------------------------- | ----------------------------------- |
| 1.1 Splash                    | `app.json` splash (Phase 6)             | —                                   |
| 1.2 Welcome                   | `src/app/(onboarding)/welcome.tsx`      | —                                   |
| 1.3 What's your name?         | `src/app/(onboarding)/name.tsx`         | step 1                              |
| 1.4 Pick what you love        | `src/app/(onboarding)/what-to-grow.tsx` | step 2                              |
| 1.5 Daily reminder            | `src/app/(onboarding)/quiet-time.tsx`   | step 3                              |
| 1.6 Create your account       | `src/app/(auth)/create-account.tsx`     | step 4                              |
| 1.7 Create account with email | `src/app/(auth)/sign-up-email.tsx`      | step 4                              |
| 1.8 Sign in                   | `src/app/(auth)/sign-in.tsx`            | title "Sign in"                     |
| 1.9 Forgot password           | `src/app/(auth)/forgot-password.tsx`    | title "Forgot password"             |
| 1.10 Check your email         | `src/app/(auth)/check-email.tsx`        | close (✕) button                    |
| 1.11 Set a new password       | `src/app/(auth)/reset-password.tsx`     | title "New password"                |
| 1.12 Verify your email        | `src/app/(auth)/verify-email.tsx`       | close (✕) + "You can do this later" |

> The order above follows the Figma file. If your team decides on a different order,
> only the `router.push(...)` lines change.

---

## Phase 1 — Navigation skeleton

Goal: the app opens on Welcome when signed out, and on Today when signed in.

### 1.1 Remove the starter template screens

- Delete `src/app/index.tsx` and `src/app/explore.tsx`.
  Why: `src/app/(tabs)/index.tsx` is already the `/` route (Today). Groups in `( )` don't
  appear in the URL, so two `index` files would both claim `/`.
- Your Button test lives in `index.tsx`; you'll use the Button again on Welcome.

### 1.2 Auth store (needed by the root layout)

You'll fill this in properly in Phase 2. For now create `src/stores/auth.ts`:

```ts
import { create } from "zustand";

export type User = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
};

type AuthState = {
  user: User | null;
  setUser: (user: User | null) => void;
};

export const useAuth = create<AuthState>((set) => ({
  user: null,
  setUser: (user) => set({ user }),
}));
```

`create` makes a **hook**. Any component can call `useAuth((s) => s.user)` and it will
re-render when `user` changes.

### 1.3 Root layout — `src/app/_layout.tsx`

Keep everything that's there (fonts, ThemeProvider), but:

- Remove the `AnimatedSplashOverlay` and `AppTabs` imports and JSX (template code).
- `import { Stack } from 'expo-router';` and `import { useAuth } from '@/stores/auth';`
- Inside the component: `const isSignedIn = useAuth((s) => s.user !== null);`
- Replace `<AnimatedSplashOverlay /><AppTabs />` with:

```tsx
<Stack screenOptions={{ headerShown: false }}>
  <Stack.Protected guard={!isSignedIn}>
    <Stack.Screen name="(onboarding)" />
    <Stack.Screen name="(auth)" />
  </Stack.Protected>
  <Stack.Protected guard={isSignedIn}>
    <Stack.Screen name="(tabs)" />
  </Stack.Protected>
</Stack>
```

- Keep the `NavigationThemeProvider` around the `Stack`.
- Since the template's splash overlay is gone, hide the splash yourself:
  `import { useEffect } from 'react';` and, **before** the `if (!fontsLoaded…) return null`
  line, add:

```tsx
useEffect(() => {
  if (fontsLoaded || fontError) SplashScreen.hideAsync();
}, [fontsLoaded, fontError]);
```

(Hooks must always run in the same order, so they go above any early `return`.)

- Above the component, set the screen the app opens on (otherwise Expo Router picks the
  first group **alphabetically**, which is `(auth)`):

```tsx
export const unstable_settings = {
  anchor: '(onboarding)',
};
```

How it works: `Stack.Protected` hides screens whose `guard` is false. Signed out, the
anchor `(onboarding)` is allowed, so the app opens there. Signed in, it's hidden, so the
app opens on the first allowed screen, `(tabs)`. After sign-up you
call `setUser(...)` then `router.replace('/')` to land on Today.

### 1.4 Group layouts

`src/app/(onboarding)/_layout.tsx`: a Stack, header hidden. Listing the screens does
**not** choose the first one (Expo Router sorts them alphabetically, so `name` would
open first). `unstable_settings.anchor` chooses it:

```tsx
import { Stack } from "expo-router";

export const unstable_settings = { anchor: "welcome" };

export default function OnboardingLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="welcome" />
      <Stack.Screen name="name" />
      <Stack.Screen name="what-to-grow" />
      <Stack.Screen name="quiet-time" />
    </Stack>
  );
}
```

`src/app/(auth)/_layout.tsx`: the same idea, listing `create-account`, `sign-up-email`,
`verify-email`, `sign-in`, `forgot-password`, `check-email`, `reset-password`.

### 1.5 Placeholder screens

Every empty file in `(onboarding)` and `(auth)` needs a default export, or Expo Router
complains. Give each one a placeholder for now:

```tsx
import { ComingSoon } from "@/components/ComingSoon";

export default function Screen() {
  return <ComingSoon title="Welcome" />;
}
```

✅ **Check:** `npx expo start` opens on "Welcome · Coming soon". Ask Claude to review.

---

## Phase 2 — Local data, stores and fake API

### 2.1 JSON data — `src/data/`

`src/data/tracks.json` (the cards on "Pick what you love"):

```json
[
  {
    "id": "bible",
    "title": "Bible reading",
    "description": "One chapter a day, book by book",
    "icon": "book",
    "theme": "bible"
  },
  {
    "id": "prayer",
    "title": "Prayer",
    "description": "Timer, prayer points, what God said",
    "icon": "prayer",
    "theme": "prayer"
  },
  {
    "id": "sermons",
    "title": "Sermons",
    "description": "Watch a CCI sermon, jot short notes",
    "icon": "sermon",
    "theme": "sermon"
  }
]
```

`src/data/quiet-times.json`:

```json
[
  {
    "id": "bible",
    "title": "Bible reading",
    "description": "One chapter a day, book by book",
    "icon": "book",
    "theme": "bible"
  },
  {
    "id": "prayer",
    "title": "Prayer",
    "description": "Timer, prayer points, what God said",
    "icon": "prayer",
    "theme": "prayer"
  },
  {
    "id": "sermons",
    "title": "Sermons",
    "description": "Watch a CCI sermon, jot short notes",
    "icon": "sermon",
    "theme": "sermon"
  }
]
```

`src/data/users.json` (fake accounts you can sign in with):

```json
[
  {
    "id": "u1",
    "name": "Tolu Adebayo",
    "email": "tolu@adebayo.ng",
    "password": "password123",
    "emailVerified": false
  }
]
```

Note: JSON can only hold text and numbers, so `"icon": "sun"` is a **name**. The
component that draws it maps names to icon components (Phase 3).

### 2.2 Types — `src/data/types.ts`

```ts
import tracks from "./tracks.json";
import quietTimes from "./quiet-times.json";

export type Track = (typeof tracks)[number];
export type TrackId = "bible" | "prayer" | "sermons";
export type QuietTime = (typeof quietTimes)[number];
export type QuietTimeId = "morning" | "afternoon" | "evening";
```

`typeof tracks` reads the type straight from the JSON, so you don't type it twice.

### 2.3 Onboarding store — `src/stores/onboarding.ts`

Holds the answers from the onboarding screens until the account is created. Same
pattern as `auth.ts`. State and actions:

| Field                  | Type           | Starts as                                               |
| ---------------------- | -------------- | ------------------------------------------------------- |
| `name`                 | `string`       | `''`                                                    |
| `tracks`               | `TrackId[]`    | `['bible', 'prayer']` (pre-selected in Figma)           |
| `quietTime`            | `QuietTimeId`  | `'morning'`                                             |
| `pendingUser`          | `User \| null` | `null`: the new account, waiting on "Verify your email" |
| `setName(name)`        |                | `set({ name })`                                         |
| `setPendingUser(user)` |                | `set({ pendingUser: user })`                            |
| `toggleTrack(id)`      |                | adds `id` if missing, removes it if present             |
| `setQuietTime(id)`     |                | `set({ quietTime: id })`                                |
| `reset()`              | `              | back to the starting values                             |

Hint for `toggleTrack`: `set((s) => ({ tracks: s.tracks.includes(id) ? s.tracks.filter((t) => t !== id) : [...s.tracks, id] }))`

### 2.4 Fake API — `src/lib/api/auth.ts`

Every function is `async` and waits a little, like a real network call. Screens only
ever call these functions, so swapping in the real API later only touches this file.

```ts
import seedUsers from "@/data/users.json";
import type { User } from "@/stores/auth";

const users = [...seedUsers];
const wait = (ms = 600) => new Promise((resolve) => setTimeout(resolve, ms));
const toUser = ({ password, ...user }: (typeof users)[number]): User => user;
```

Write these four functions:

| Function                            | Does                                                                                | Throws (`throw new Error('…')`)                |
| ----------------------------------- | ----------------------------------------------------------------------------------- | ---------------------------------------------- |
| `signIn(email, password)`           | finds the user, returns `toUser(found)`                                             | `'Wrong email or password'`                    |
| `signUp({ name, email, password })` | pushes a new user (`id: String(Date.now())`, `emailVerified: false`) and returns it | `'Email already in use'` if the email exists   |
| `sendResetLink(email)`              | just `await wait()`                                                                 | nothing (never reveal whether an email exists) |
| `resetPassword(password)`           | just `await wait()`                                                                 | nothing                                        |

Compare emails with `.trim().toLowerCase()` on both sides.

### 2.5 Form rules — `src/schemas/auth.ts`

Use `zod`. Each schema describes one form:

```ts
import { z } from "zod";

export const signInSchema = z.object({
  email: z.email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
});
export type SignInForm = z.infer<typeof signInSchema>;
```

Write the rest the same way:

- `signUpSchema`: `name` (min 1), `email`, `password` (min 8, message "At least 8 characters")
- `emailSchema`: `email` (for Forgot password)
- `newPasswordSchema`: `password` (min 8) and `confirm`, then
  `.refine((v) => v.password === v.confirm, { message: "Passwords don't match", path: ['confirm'] })`

✅ **Check:** `npx tsc --noEmit` passes. Ask Claude to review Phase 2.

---

## Phase 3 — Shared components

Build these before the screens. They appear on almost every screen. All go in
`src/components/`. Measurements are from Figma.

### 3.1 `useThemeColor` — `src/hooks/useThemeColor.ts`

Some props need a colour **string**, not a class: icon `color`, `placeholderTextColor`,
`boxShadow`. This hook returns the right hex for Light or Dark.

```ts
import { useColorScheme } from "nativewind";
import { colors } from "@/theme/colors";

export function useThemeColor(token: keyof typeof colors) {
  const { colorScheme } = useColorScheme();
  return colors[token][colorScheme ?? "light"];
}
```

Use: `const ink = useThemeColor('text-primary');`

### 3.2 `Screen` — the page wrapper

Every screen sits on `bg-bg-app` with 24px side padding, below the notch and above the
home bar.

- `import { useSafeAreaInsets } from 'react-native-safe-area-context';`
- Props: `children`, optional `footer` (the bottom button area).
- Structure:

```
View  flex-1 bg-bg-app, style paddingTop: insets.top + 14
├─ ScrollView  flex-1, contentContainerClassName="px-xl gap-md pb-xl", keyboardShouldPersistTaps="handled"
│    {children}
└─ View  px-xl gap-lg, style paddingBottom: Math.max(insets.bottom, 24)
     {footer}
```

- Wrap the whole thing in `KeyboardAvoidingView` (from `react-native`) with
  `behavior={Platform.OS === 'ios' ? 'padding' : undefined}` and `className="flex-1"`,
  so the keyboard pushes the button up instead of covering it.
- Why `style` for the insets: they're numbers that change per phone, so they can't
  be class names.

### 3.3 `Button` — extend the one you built

Figma has 4 styles. Add a `variant` prop and a `disabled` prop:

| variant             | Box                                               | Label                 |
| ------------------- | ------------------------------------------------- | --------------------- |
| `primary` (default) | `bg-brand-green-fill`                             | `text-text-on-dark`   |
| `secondary`         | `bg-bg-card border-[1.5px] border-border-default` | `text-text-primary`   |
| `prayer`            | `bg-track-prayer`                                 | `text-text-on-accent` |
| disabled            | `opacity-50`, and pass `disabled` to `Pressable`  | —                     |

Also add a `loading` prop: when true, show `<ActivityIndicator color=… />` instead of the
label, and disable the button. You'll need this for sign in and sign up.

Tip: keep the class strings in an object, e.g. `const box = { primary: '…', secondary: '…' }`,
then `className={\`h-14 … ${box[variant]}\`}`.

### 3.4 `Lamb` — the mascot

- `import { Image } from 'expo-image';`
- Props: `pose: 'hello' | 'happy' | 'sleepy' | 'waiting' | 'bookworm' | 'at-the-cross'`, `height: number`.
- Map poses to files (images need fixed `require` paths, not template strings):

```ts
const poses = {
  hello: require("@/assets/lamb/hello.svg"),
  happy: require("@/assets/lamb/happy.svg"),
  // …the other four
};
```

- Width keeps the shape: the poses are 244 × 267, except `bookworm` 245 × 283 and
  `at-the-cross` 357 × 291. Store the ratio next to each file, then
  `style={{ height, width: height * ratio }}` and `contentFit="contain"`.
- Use `style`, not `className`, on `expo-image`. NativeWind only styles React Native's own
  components out of the box.
- Add `accessibilityLabel="Lamb"`, or `accessible={false}` when it's decoration.

### 3.5 `SpeechBubble`

Lamb's speech. White card, Kalam font.

- `View`: `bg-bg-card rounded-[22px] px-md py-3`, and a hard shadow with no blur:
  `style={{ boxShadow: \`0px 4px 0px 0px ${useThemeColor('shadow-bubble')}\` }}`
- `Text`: `font-bubble text-[15px] leading-[20px] uppercase text-text-primary`
- Props: `children` (the text), optional `className` for size/position.

### 3.6 `LambSays` — Lamb next to a bubble

Used on 1.4, 1.5 and 1.6: `View flex-row items-center gap-xs` →
`<Lamb pose=… height={105} />` + `<SpeechBubble className="flex-1">`.
Props: `pose`, `children`.

### 3.7 `OnboardingProgress`

4 bars in a row, the first `step` filled.

- Row: `flex-row gap-xs flex-1`
- Each bar: `h-[6px] flex-1 rounded-[3px]`, filled `bg-brand-green-fill`, empty `bg-border-default`
- Build it with `[1, 2, 3, 4].map((n) => <View key={n} className={…} />)`.
  The `key` lets React tell the bars apart.
- `accessibilityLabel={\`Step ${step} of 4\`}` on the row.

### 3.8 `TopBar`

The row at the top of most screens: `View flex-row items-center gap-md h-6`.

- Left: back button. `Pressable` with `onPress={() => router.back()}`, `hitSlop={12}`
  (makes the tap area bigger than the 24px icon), `accessibilityLabel="Go back"`.
  Icon: `import { AltArrowLeftIcon } from '@solar-icons/react-native/linear/alt-arrow-left';`
  then `<AltArrowLeftIcon size={24} color={ink} />`.
- Then **one** of: `step` (shows `<OnboardingProgress step={step} />`) or `title`
  (`font-sans-semibold text-[13px] text-text-secondary`).
- `variant="close"`: shows `CloseCircleIcon` (from `/linear/close-circle`, size 26)
  instead of the arrow, and an optional `right` text pushed to the far right
  (`justify-between`). Used on 1.10 and 1.12.

### 3.9 `Headline` — titles with a green word

Most titles have one green part ("Save your **streak**"). In React Native a `<Text>`
inside a `<Text>` **does** inherit the outer styles, so:

```tsx
<Text className="font-display text-display-l text-text-primary">
  Save your <Text className="text-brand-green">streak</Text>
</Text>
```

Make a small component: props `children` and `highlight`, rendering
`{children} <Text className="text-brand-green">{highlight}</Text>`, plus an optional
`after` for the "?" in "Forgot your password?".

### 3.10 `TextField`

The most important one: used on 1.3, 1.7, 1.8, 1.9, 1.11.

Props: `label`, `value`, `onChangeText`, `onBlur`, `helper?`, `error?`,
`secureTextEntry?`, plus any `TextInput` props passed through (`keyboardType`,
`autoComplete`, `textContentType`, `autoCapitalize`, `returnKeyType`…). Type them with
`TextInputProps` from `react-native`.

Structure:

```
View gap-xs
├─ Text label      font-sans-semibold text-[13px] text-text-secondary
├─ View field      flex-row items-center gap-sm bg-bg-card rounded-md pl-lg pr-md
│  │               border: default  border-[1.5px] border-border-default
│  │                       focused  border-2 border-brand-green
│  │                       error    border-2 border-accent-rose
│  ├─ TextInput    flex-1 py-md font-sans text-body-l text-text-primary
│  │               placeholderTextColor={useThemeColor('text-secondary')}
│  │               selectionColor / cursorColor = useThemeColor('brand-green')
│  └─ (password) Pressable eye toggle: EyeIcon / EyeClosedIcon (/linear/eye, /linear/eye-closed), size 22
└─ Text helper     font-sans text-caption; text-accent-rose when error, else text-text-secondary
```

- Track focus with `const [focused, setFocused] = useState(false)` and the TextInput's
  `onFocus` / `onBlur` (call the `onBlur` prop too, react-hook-form needs it).
- Eye toggle: `const [hidden, setHidden] = useState(true)` and
  `secureTextEntry={secureTextEntry && hidden}`.
- `error` wins over `helper` when both are set.

### 3.11 `PasswordStrength`

Under password fields on 1.7 and 1.11. Prop: `password: string`.

- Score 0–4, one point each for: length ≥ 8, a number, upper + lower case, a symbol.
- Label and colour: 0–1 **Weak** `accent-rose`, 2–3 **Fair** `track-prayer`, 4 **Strong** `brand-green-fill`.
- Row `flex-row items-center gap-sm h-5`: 4 bars (`h-[5px] flex-1 rounded-[3px]`,
  filled ones in the level colour, others `bg-border-default`), then the label
  `font-sans-semibold text-[13px]` in the level's text colour.
- Hide it while `password` is empty.

### 3.12 `SignInButton`

Apple, Google and Email on 1.6 and 1.8. Prop: `provider`, `onPress`.
All: `h-14 w-full flex-row items-center justify-center gap-sm rounded-full px-xl`.

| provider | Box                                                            | Logo (20px)                                                 | Label (17px)                                                            |
| -------- | -------------------------------------------------------------- | ----------------------------------------------------------- | ----------------------------------------------------------------------- |
| `apple`  | `bg-brand-ext-apple-black`                                     | `assets/brand/apple-white.svg` (light) / `apple.svg` (dark) | "Continue with Apple", `font-sans-semibold text-brand-ext-apple-fg`     |
| `google` | `bg-brand-ext-google-bg border border-brand-ext-google-border` | `assets/brand/google.svg` (never recolour)                  | "Continue with Google", `font-sans-semibold text-brand-ext-google-text` |
| `email`  | `bg-bg-card border-[1.5px] border-border-default`              | `LetterIcon` (`/linear/letter`)                             | "Continue with email", `font-sans-semibold text-text-primary`           |

(The Apple colours flip in dark mode because Apple's rules say black button on light,
white button on dark. The tokens already do that.)
Figma uses Roboto for Google's label; we use Inter to avoid loading a 5th font.

### 3.13 `TextLink`

Underlined green links ("Sign in", "Forgot password?", "Resend"):
`Text` with `font-sans-semibold text-[13px] text-brand-green underline` and `onPress`.
For "Already have an account? **Sign in**", nest it inside a
`Text className="font-sans-semibold text-[13px] text-text-primary text-center"`.

✅ **Check:** put each component on a placeholder screen to see it, then ask Claude to
review `src/components/`.

---

## Phase 4 — Onboarding screens

Every screen uses `<Screen footer={…}>`. Buttons go in the footer.
Navigate with `import { router } from 'expo-router';`
→ `router.push('/name')` (adds a screen) or `router.replace(...)` (swaps it, no back).

### 4.1 Welcome — `(onboarding)/welcome.tsx` (Figma 1.2)

Content, top to bottom:

1. Headline (`Display/XL`), 4 parts, green on "the Word," and "at a time":
   `Text className="font-display text-display-xl uppercase text-text-primary"` with two nested green `Text`s.
2. Wave under it: `Image` from expo-image, `source={require('@/assets/decor/wave.svg')}`,
   `style={{ width: 120, height: 12 }}`, `mt-md`.
3. Intro: `font-sans text-[15px] leading-[22px] text-text-secondary`, `mt-lg`, `max-w-[280px]`:
   "Read your Bible, pray with a timer, and keep notes from sermons. Lamb keeps you company."
4. Lamb area, a `View className="mt-xl flex-1 min-h-[300px]"`:
   - `SpeechBubble` "Let's walk together!" (`font-bubble text-[17px]`), top-left, `self-start`.
   - `<Lamb pose="happy" height={251} />`, `self-end`, overlapping a little upward (`-mt-xl`).

Footer:

- `<Button label="Get started" onPress={() => router.push('/name')} />`
- `TextLink` "I already have an account" in `text-text-primary` (not green), centred →
  `router.push('/sign-in')`

No TopBar on this screen.

### 4.2 Name — `(onboarding)/name.tsx` (Figma 1.3)

- `<TopBar step={1} />`
- Centred column (`items-center`, `mt-[120px]`):
  - `SpeechBubble` "Hi! I'm Lamb." (`text-[18px]`), offset right (`self-end mr-lg`)
  - `<Lamb pose="hello" height={218} />`
  - Title "What's your name?": `font-display text-[30px] leading-[34px] text-text-primary text-center mt-lg`
  - Name input: **not** the labelled `TextField`. A pill: `TextInput` with
    `h-14 w-full rounded-[28px] border-2 border-border-default bg-bg-card text-center font-sans text-[17px] text-text-primary`,
    placeholder "Type your name", `autoCapitalize="words"`, `autoComplete="name"`,
    `textContentType="givenName"`, `returnKeyType="next"`, `onSubmitEditing={next}`.
- State: `const name = useOnboarding((s) => s.name)` and `setName`, so the input keeps its
  value when the user goes back.
- Footer: `Button "Continue"`, `disabled={name.trim() === ''}`, `onPress={next}` where
  `next` = `router.push('/what-to-grow')`.

### 4.3 What to grow — `(onboarding)/what-to-grow.tsx` (Figma 1.4)

- `<TopBar step={2} />`
- `<LambSays pose="hello">Start small. You can add more later.</LambSays>` (`mt-xl`)
- `<Headline highlight="grow in">Pick what you want to</Headline>` (`mt-md`)
- Subtitle: `font-sans text-body-m text-text-secondary`: "Your streak only counts what you pick."
- List: `tracks.map((t) => <TrackCard key={t.id} track={t} selected={…} onPress={() => toggleTrack(t.id)} />)`, `gap-md`
- Footer: `Button "Continue"`, `disabled={tracks.length === 0}` → `router.push('/quiet-time')`

**New component `TrackCard`** (`src/components/TrackCard.tsx`). Card colours per theme:

| theme  | Card              | Text                  | Icon tile           |
| ------ | ----------------- | --------------------- | ------------------- |
| bible  | `bg-track-bible`  | `text-text-on-fill`   | `bg-alpha-white-18` |
| prayer | `bg-track-prayer` | `text-text-on-accent` | `bg-alpha-white-30` |
| sermon | `bg-track-sermon` | `text-text-on-fill`   | `bg-alpha-white-18` |

- `Pressable` row: `h-24 flex-row items-center gap-md rounded-[22px] px-lg`
  - **selected:** `border-[3px] border-text-primary` and
    `style={{ boxShadow: \`4px 5px 0px 0px ${ink}\` }}`
  - not selected: `border-[3px] border-transparent` (keeps the size the same)
- Icon tile: `size-[52px] rounded-[16px] items-center justify-center`, icon size 28 in the
  text colour. Icons: `book` → `Book2Icon` (`/linear/book-2`), `prayer` → `HandHeartIcon`
  (`/linear/hand-heart`), `sermon` → `PlayCircleIcon` (`/linear/play-circle`).
  Keep an object `const icons = { book: Book2Icon, … }`, then `const Icon = icons[track.icon]` and render `<Icon … />`.
- Middle (`flex-1`): title `font-display-bold text-[20px] leading-[24px]`, description
  `font-sans text-[13px] leading-[18px]`, both in the text colour.
- Right: selected → `CheckCircleIcon` (`/bold/check-circle`) size 30, white for Bible and Sermons,
  ink for Prayer; not selected → an empty ring `size-[30px] rounded-full border-2 border-bg-card`.
- Accessibility: `accessibilityRole="checkbox"` and `accessibilityState={{ checked: selected }}`.

### 4.4 Quiet time — `(onboarding)/quiet-time.tsx` (Figma 1.5)

- `<TopBar step={3} />`
- `<LambSays pose="sleepy">I'll give you a gentle nudge. No guilt, promise!</LambSays>`
- `<Headline highlight="quiet time?">When's your</Headline>`
- Options from `quiet-times.json`, `gap-[10px]`, each a **`TimeOption`** (below)
- Grace-days note, `mt-sm`: `View flex-row gap-md rounded-[18px] bg-bg-muted p-md`
  - `ShieldCheckIcon` (`/linear/shield-check`) size 24, ink
  - `Text className="flex-1 font-sans text-[13px] leading-[19px] text-text-primary"`:
    nested bold `Text className="font-sans-bold"` "Grace days." then
    " Miss a day? You get 2 a month and your streak stays safe."
- Footer: `Button "Let's go!"` → `router.push('/create-account')`

**New component `TimeOption`**: `Pressable h-[68px] flex-row items-center gap-md rounded-[18px] bg-bg-card px-lg`

- selected `border-2 border-text-primary`, else `border-2 border-border-default`
- icon (26, ink): `sun` → `SunIcon` (`/linear/sun`), `sun-fog` → `SunFogIcon` (`/linear/sun-fog`), `moon` → `MoonStarsIcon` (`/linear/moon-stars`)
- `flex-1` column: label `font-sans-semibold text-[16px] text-text-primary`,
  time `font-sans text-[13px] text-text-secondary`
- selected → `CheckCircleIcon` (`/bold/check-circle`) size 26, colour `brand-green`
- `accessibilityRole="radio"`, `accessibilityState={{ checked: selected }}`

---

## Phase 5 — Account screens

### Forms: the react-hook-form pattern

Every form screen uses the same 4 parts. Learn it once on Sign in, then repeat:

```tsx
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { signInSchema, type SignInForm } from '@/schemas/auth';

const { control, handleSubmit, setError, formState } = useForm<SignInForm>({
  resolver: zodResolver(signInSchema),
  defaultValues: { email: '', password: '' },
});

// one Controller per field
<Controller
  control={control}
  name="email"
  render={({ field, fieldState }) => (
    <TextField
      label="Email"
      value={field.value}
      onChangeText={field.onChange}
      onBlur={field.onBlur}
      error={fieldState.error?.message}
      keyboardType="email-address"
      autoCapitalize="none"
      autoComplete="email"
      textContentType="emailAddress"
    />
  )}
/>

// the submit button
<Button label="Sign in" loading={formState.isSubmitting} onPress={handleSubmit(onSubmit)} />
```

`handleSubmit` checks the schema first and only calls `onSubmit` when everything is
valid. Inside `onSubmit`, use `try { await api… } catch (e) { setError(…) }` to show
API errors under a field.

### 5.1 Create account — `(auth)/create-account.tsx` (Figma 1.6)

- `<TopBar step={4} />`
- `<LambSays pose="happy">Let's keep your streak safe!</LambSays>` (Lamb height 116)
- `<Headline highlight="streak">Save your</Headline>`
- Body: `font-sans text-body-m text-text-secondary`: "Create a free account so your streak,
  journal and circles are backed up and follow you to a new phone."
- `gap-3 pt-xs` column: `SignInButton` apple, google, email
  - Apple / Google: for now, `Alert.alert('Coming soon', 'Apple and Google sign-in arrive with the API.')`
  - Email → `router.push('/sign-up-email')`
- Privacy note: `View flex-row items-center gap-sm rounded-sm bg-chip-green-bg px-md py-sm`,
  `LockIcon` (`/linear/lock`) 18 ink, `Text font-sans text-caption text-text-primary flex-1`:
  "Your journal is encrypted on your phone before it syncs."
- Footer (`gap-lg`):
  - Terms: `font-sans text-caption text-text-secondary text-center` with nested underlined
    `text-text-primary` "Terms of Service" and "Privacy Policy" (no `onPress` yet)
  - "Already have an account? **Sign in**" → `router.push('/sign-in')`

### 5.2 Create account with email — `(auth)/sign-up-email.tsx` (Figma 1.7)

- `<TopBar step={4} />`, `<Headline highlight="account">Create your</Headline>`
- Form (`signUpSchema`), `defaultValues.name` = the name from the onboarding store
  - Name: `autoComplete="name"`
  - Email: same props as the sign-in email field
  - Password: `secureTextEntry`, `helper="At least 8 characters"`, `autoComplete="new-password"`,
    `textContentType="newPassword"`, then `<PasswordStrength password={watch('password')} />`
    (`watch` comes from `useForm` too)
- Footer: `Button "Create account"` (loading), then "Already have an account? **Sign in**"
- `onSubmit`:
  1. `const user = await signUp(values)`
  2. on `'Email already in use'` → `setError('email', { message: 'That email already has an account. Sign in instead?' })` and stop
  3. `setPendingUser(user)`, then `router.push('/verify-email')`.
     Don't call `setUser` yet: signing in flips the guard in the root layout and jumps
     straight to Today, skipping the verify screen.
  4. The verify screen signs the user in when they tap Continue.

### 5.3 Verify your email — `(auth)/verify-email.tsx` (Figma 1.12)

- Read the new account: `const pendingUser = useOnboarding((s) => s.pendingUser);`
  and use `pendingUser?.email` in the text below.
- `<TopBar variant="close" right="You can do this later" />`; close does the same as Continue
- `<Lamb pose="bookworm" height={170} />` centred, `pt-sm`
- Title `font-display-bold text-heading-m text-text-primary text-center`:
  "Confirm your email so you never lose your streak"
- Body `font-sans text-body-m text-text-secondary text-center`:
  `We sent a link to ${email}. Tap it whenever you are ready. You can keep going now.`
- Resend card: `flex-row items-center gap-3 rounded-md bg-bg-card px-md py-3`
  - `LetterIcon` 22 ink
  - `flex-1` column: "Didn't get it?" `font-sans-semibold text-label-m`, "Check spam, or send it again."
    `font-sans text-caption text-text-secondary`
  - `TextLink "Resend"` → `Alert.alert('Sent', 'We sent it again.')`
- Footer: `Button "Continue"` → `setUser(pendingUser)`, then `reset()` the onboarding store,
  then `router.replace('/')`. Under it, "Wrong email? **Change it**" → `router.back()`.

### 5.4 Sign in — `(auth)/sign-in.tsx` (Figma 1.8)

- `<TopBar title="Sign in" />`
- Row `flex-row items-center gap-xs`: `<Lamb pose="happy" height={84} />` + column:
  "Welcome back" `font-display text-display-l`, "Your streak missed you." `font-sans text-body-m text-text-secondary`
- Form (`signInSchema`): Email, Password (`secureTextEntry`, `autoComplete="current-password"`, `textContentType="password"`)
- `TextLink "Forgot password?"`, aligned right (`self-end`) → `router.push('/forgot-password')`
- `Button "Sign in"` (loading) **in the scroll content**, not the footer
- Divider: `flex-row items-center gap-sm`, two `h-px flex-1 bg-border-default` lines around
  "or" (`font-sans text-caption text-text-secondary`)
- `SignInButton` apple, google (same alert as 5.1)
- Footer: "New here? **Create an account**" → `router.push('/create-account')`
- `onSubmit`: `const user = await signIn(email, password)` → `setUser(user)` → `router.replace('/')`.
  On error: `setError('password', { message: 'Wrong email or password' })` (Figma 11.16).
- Try it with `tolu@adebayo.ng` / `password123`.

### 5.5 Forgot password — `(auth)/forgot-password.tsx` (Figma 1.9)

- `<TopBar title="Forgot password" />`
- `<Headline highlight="password" after="?">Forgot your</Headline>`
- Body: "Enter the email you signed up with and we'll send you a link to set a new one."
- One field (`emailSchema`), `autoFocus`
- Footer: `Button "Send reset link"` (loading) → `await sendResetLink(email)` →
  `router.push({ pathname: '/check-email', params: { email } })`

### 5.6 Check your email — `(auth)/check-email.tsx` (Figma 1.10)

- `<TopBar variant="close" />` → `router.dismissTo('/sign-in')` (goes back to Sign in, closing the screens on top)
- `<Lamb pose="waiting" height={180} />` centred, `pt-5`
- Title "Check your email" `font-display text-display-l text-center`
- Body `text-center`: `We sent a reset link to ${email}. It works for 30 minutes.`
- Tip: `flex-row items-center gap-sm rounded-sm bg-bg-muted px-md py-sm`, `LetterIcon` 18 secondary,
  "Can't find it? Check spam or promotions." `font-sans text-caption text-text-secondary`
- Footer:
  - `Button "Open email app"`: there's no real email locally, so use it to fake tapping the link:
    `router.push('/reset-password')`
  - Resend timer, centred `flex-row items-center gap-xs`: `ClockCircleIcon` (`/linear/clock-circle`) 16 +
    `font-sans-semibold text-[13px] text-text-secondary` "Resend in 0:45"
- **Countdown**: `const [seconds, setSeconds] = useState(45)` and a `useEffect` that starts
  `setInterval(() => setSeconds((s) => s - 1), 1000)` and **returns** `() => clearInterval(id)`
  (cleanup, so it stops when you leave the screen). Stop at 0. At 0, show
  `TextLink "Resend link"` instead, which calls `sendResetLink` and sets `seconds` back to 45.
  Format: `` `0:${String(seconds).padStart(2, '0')}` ``

### 5.7 Set a new password — `(auth)/reset-password.tsx` (Figma 1.11)

- `<TopBar title="New password" />`
- `<Headline highlight="password">Set a new</Headline>`
- Body: "Choose something you have not used here before."
- Form (`newPasswordSchema`): "New password" + `PasswordStrength`, "Confirm password"
  - Confirm helper: when both are filled and equal, show "Passwords match"
- Footer: `Button "Save password"` (loading) → `await resetPassword(password)` →
  `Alert.alert('Password saved', 'Sign in with your new password.')` → `router.dismissTo('/sign-in')`

---

## Phase 6 — Finish

1. **Splash (1.1)**: Claude can export the Figma splash art and set it in `app.json`
   (`expo-splash-screen` plugin, background `#357a48`). It's config only; it needs a
   new dev build to show.
2. **Error states** from Figma 11.16–11.19 (wrong password, email in use, weak password,
   expired link): the fake API already throws the first two. Check they show under the
   right field.
3. **Dark mode**: switch the simulator to dark (iOS: Settings ▸ Developer ▸ Dark
   Appearance) and walk the flow. Nothing should be hard to read.
4. Run `npx tsc --noEmit` and `npx expo lint`, then ask Claude for a final review.

---

## Icon cheat sheet

All from Solar. Import each icon from its own file, so the app only bundles the icons
you use:

```ts
import { AltArrowLeftIcon } from "@solar-icons/react-native/linear/alt-arrow-left";
// <AltArrowLeftIcon size={24} color={ink} />
```

| Used for                      | Import path                                         | Name                                     |
| ----------------------------- | --------------------------------------------------- | ---------------------------------------- |
| Back                          | `linear/alt-arrow-left`                             | `AltArrowLeftIcon`                       |
| Close                         | `linear/close-circle`                               | `CloseCircleIcon`                        |
| Bible                         | `linear/book-2`                                     | `Book2Icon`                              |
| Prayer                        | `linear/hand-heart`                                 | `HandHeartIcon`                          |
| Sermons                       | `linear/play-circle`                                | `PlayCircleIcon`                         |
| Morning / Afternoon / Evening | `linear/sun`, `linear/sun-fog`, `linear/moon-stars` | `SunIcon`, `SunFogIcon`, `MoonStarsIcon` |
| Grace days                    | `linear/shield-check`                               | `ShieldCheckIcon`                        |
| Selected                      | `bold/check-circle`                                 | `CheckCircleIcon`                        |
| Privacy                       | `linear/lock`                                       | `LockIcon`                               |
| Email                         | `linear/letter`                                     | `LetterIcon`                             |
| Timer                         | `linear/clock-circle`                               | `ClockCircleIcon`                        |
| Show / hide password          | `linear/eye`, `linear/eye-closed`                   | `EyeIcon`, `EyeClosedIcon`               |

## Type cheat sheet

| Figma style          | className                                      |
| -------------------- | ---------------------------------------------- |
| Display/XL (Welcome) | `font-display text-display-xl uppercase`       |
| Display/L (titles)   | `font-display text-display-l`                  |
| Heading/M            | `font-display-bold text-heading-m`             |
| Body/L (inputs)      | `font-sans text-body-l`                        |
| Body/M               | `font-sans text-body-m`                        |
| Label/M              | `font-sans-semibold text-label-m`              |
| Caption              | `font-sans text-caption`                       |
| Bubble               | `font-bubble uppercase` + size from the screen |
