/**
 * Keeps the home screen and lock screen widgets (src/widgets/) up to date.
 *
 * The widgets can't read our stores: they run in a separate runtime inside the widget
 * extension. So the app works out everything they show and hands it over with expo-widgets,
 * which saves it in the shared app group (iOS) / widget storage (Android).
 *
 * On iOS we send a timeline: one entry per hour until tomorrow night, so Lamb's mood
 * (morning → evening → night) and "3 h left" change on their own while the app is closed.
 * Android only takes one snapshot, refreshed whenever the app changes something.
 *
 * Widgets need a development build. In Expo Go (and on web) the native module is missing,
 * so everything here quietly does nothing.
 */
import { requireOptionalNativeModule } from "expo";
import { Asset } from "expo-asset";
import Constants, { ExecutionEnvironment } from "expo-constants";
import { File } from "expo-file-system";
import { AppState, Platform } from "react-native";

import tracks from "@/data/tracks.json";
import type { TrackId } from "@/data/types";
import { chapterName, nextChapter, readingMinutes } from "@/lib/bible";
import { addDays, dayKey, weekOf } from "@/lib/dates";
import { isDayComplete, keepsStreak, streakLength } from "@/lib/progress";
import { todaysSermon } from "@/lib/sermons";
import { verseOfTheDay } from "@/lib/verse-of-the-day";
import { useAuth } from "@/stores/auth";
import { useBible } from "@/stores/bible";
import { usePrayer } from "@/stores/prayer";
import { usePreferences } from "@/stores/preferences";
import { useProgress } from "@/stores/progress";
import type { LambaWidgetProps, LambaWidgets, WidgetMood, WidgetTask } from "@/widgets/types";

const ALL_TRACKS = tracks.map((t) => t.id as TrackId);

/** Lamb picture per mood. PNGs, because widgets can't draw SVGs. Exported from Figma 9.1. */
const LAMBS = {
  morning: require("@/assets/widgets/lamb-hello.png"),
  halfway: require("@/assets/widgets/lamb-waiting.png"),
  atRisk: require("@/assets/widgets/lamb-sad.png"),
  fullDay: require("@/assets/widgets/lamb-too-cool.png"),
  night: require("@/assets/widgets/lamb-bedtime.png"),
  verse: require("@/assets/widgets/lamb-praying.png"),
} as const;
type LambKey = keyof typeof LAMBS;

// ---------- What the widgets show ----------

/** Evening starts at 5 pm, night at 9 pm. */
const EVENING = 17;
const NIGHT = 21;

/** Everything the widgets need, worked out for one moment in time (pure, no native calls). */
export function widgetSnapshot(date: Date, lambs: Partial<Record<LambKey, string>> = {}): LambaWidgetProps {
  const { done, graceUsed } = useProgress.getState();
  const plan = usePreferences.getState().tracks;
  const firstName = useAuth.getState().user?.name.split(" ")[0] ?? "";
  const { current, lastRead } = useBible.getState();
  const prayerMinutes = usePrayer.getState().settings.minutes;

  const progress = { done, plan, graceUsed };
  const doneToday = done[dayKey(date)] ?? [];
  const planTracks = ALL_TRACKS.filter((id) => plan.includes(id));
  const doneCount = planTracks.filter((id) => doneToday.includes(id)).length;
  const planCount = planTracks.length;
  const full = isDayComplete(done, plan, date);
  const streak = streakLength(progress, date);
  const upNext = planTracks.find((id) => !doneToday.includes(id));

  const hour = date.getHours();
  const hoursLeft = Math.max(1, 24 - hour);
  const mood: WidgetMood = full
    ? hour >= NIGHT
      ? "night"
      : "fullDay"
    : hour >= EVENING
      ? "atRisk"
      : doneCount > 0
        ? "halfway"
        : "morning";

  // Bible: the chapter to read now, and the one after it for "Tomorrow: Genesis 4".
  const bibleDone = doneToday.includes("bible");
  const readToday = lastRead && dayKey(new Date(lastRead.at)) === dayKey(date);
  const reading = chapterName(current);
  const tomorrowPos = bibleDone ? nextChapter(readToday ? lastRead : current) : current;
  const sermon = todaysSermon(date);

  const shortOf = (id: TrackId) =>
    id === "bible" ? reading : id === "prayer" ? `Pray ${prayerMinutes} min` : plan.includes(id) ? "Sermon" : "Sermon · optional";
  const titleOf = (id: TrackId) =>
    id === "bible" ? reading : id === "prayer" ? "Prayer time" : plan.includes(id) ? sermon.title : "Watch a sermon";
  const metaOf = (id: TrackId) => {
    if (id === "bible") return `Bible · ${readingMinutes(current)} min`;
    if (id === "prayer") return doneToday.includes(id) ? `${prayerMinutes} min` : `${prayerMinutes} min · tap to start`;
    return plan.includes(id) ? "Sermon" : "Optional";
  };
  const tasks: WidgetTask[] = ALL_TRACKS.map((id) => ({
    id,
    short: shortOf(id),
    title: titleOf(id),
    meta: metaOf(id),
    done: doneToday.includes(id),
    next: id === upNext,
    optional: !plan.includes(id),
  }));

  const nextName = upNext === "bible" ? reading : upNext === "prayer" ? "Prayer" : "Sermon";
  const nextVerb = upNext === "bible" ? "Read next" : upNext === "prayer" ? "Pray next" : "Watch next";
  const doneNames = planTracks.map((id) => (id === "bible" ? "Bible" : id === "prayer" ? "prayer" : "sermon"));

  let title: string;
  let subtitle: string;
  switch (mood) {
    case "morning":
      title = `Good ${hour < 12 ? "morning" : "afternoon"}${firstName ? `, ${firstName}` : ""}`;
      subtitle = upNext ? `${nextName} is ready` : "Open Lamba to start";
      break;
    case "halfway":
      title = `${nextName} waiting`;
      subtitle = `${doneCount} of ${planCount} done · ${hoursLeft} h left`;
      break;
    case "atRisk":
      title = "Lamb misses you";
      subtitle = streak > 0 ? "Streak ends at midnight" : "There's still time today";
      break;
    case "fullDay":
      title = "All done!";
      subtitle = "Full day. Well done!";
      break;
    case "night":
      title = "Good night";
      subtitle = "See you tomorrow";
      break;
  }

  const message =
    mood === "atRisk"
      ? streak > 0
        ? "Your streak ends at midnight. One chapter is enough."
        : "There's still time today. One chapter is enough."
      : mood === "night"
        ? "Rest well. Lamb's proud of you."
        : `Full day! ${joinNames(doneNames)} done.`;

  const today = dayKey(date);
  const week = weekOf(date).map((d, i) => ({
    letter: "MTWTFSS"[i], // weekOf starts on Monday
    date: d.getDate(),
    done: dayKey(d) <= today && keepsStreak(progress, d),
    today: dayKey(d) === today,
    future: dayKey(d) > today,
  }));

  const verse = verseOfTheDay(date);
  const lambKey: LambKey = mood;

  return {
    mood,
    streak,
    title,
    subtitle,
    greeting: mood === "night" || mood === "fullDay"
      ? `Full day${firstName ? `, ${firstName}` : ""}!`
      : `Hey, ${firstName || "friend"}!`,
    summary: planCount > 0 ? `${doneCount} of ${planCount} done · keep going` : "Pick a plan in Lamba",
    message,
    inline: full ? `${streak}-day streak · Full day` : `${streak}-day streak · ${nextVerb}`,
    doneCount,
    planCount,
    hoursLeft,
    tasks,
    week,
    nextReading: reading,
    tomorrow: tomorrowPos ? `Tomorrow: ${chapterName(tomorrowPos)}` : "",
    prayerMinutes,
    prayerDone: doneToday.includes("prayer"),
    verseText: verse.text,
    verseRef: verse.ref,
    lamb: lambs[lambKey] ?? "",
    verseLamb: lambs.verse ?? "",
  };
}

/** "Bible and prayer", "Bible, prayer and sermon". */
function joinNames(names: string[]) {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

// ---------- Talking to the widgets ----------

/**
 * The widget files (src/widgets/widgets.ios|android.tsx) import expo-widgets, whose module
 * calls requireNativeModule("ExpoWidgets") as soon as it's evaluated, and that throws where the
 * native module is missing (Expo Go, web, or a dev build made before expo-widgets was added).
 * So nothing in the app imports them at the top level: they're only `require`d here, lazily,
 * after three checks, and inside try/catch.
 */
let loaded: LambaWidgets | null | undefined;
function getWidgets(): LambaWidgets | null {
  if (loaded !== undefined) return loaded;
  loaded = null;
  try {
    if (Platform.OS !== "ios" && Platform.OS !== "android") return null;
    // 1. Expo Go never has widgets.
    if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return null;
    // 2. The native module must really be installed in this build (the JSI module, plus the
    //    same lookup expo-widgets itself does), so its own requireNativeModule can't throw.
    const jsiModules = (globalThis as { expo?: { modules?: Record<string, unknown> } }).expo?.modules;
    if (!jsiModules?.ExpoWidgets || !requireOptionalNativeModule("ExpoWidgets")) return null;
    // 3. Only now load the widget files (and with them expo-widgets).
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    loaded = (require("@/widgets/widgets") as { widgets: LambaWidgets }).widgets;
  } catch (e) {
    loaded = null;
    console.warn("Widgets unavailable", e);
  }
  return loaded;
}

/** Copies the lamb PNGs into the folder widgets can read (once per install). */
let lambUris: Partial<Record<LambKey, string>> | null = null;
async function copyLambs(directory: string | null | undefined): Promise<Partial<Record<LambKey, string>>> {
  if (lambUris) return lambUris;
  if (!directory) return {};
  const uris: Partial<Record<LambKey, string>> = {};
  for (const key of Object.keys(LAMBS) as LambKey[]) {
    try {
      // "v1" in the name: bump it when the pictures change, so old copies aren't reused.
      const target = new File(directory, `lamb-${key}-v1.png`);
      if (!target.exists) {
        const asset = await Asset.fromModule(LAMBS[key]).downloadAsync();
        if (!asset.localUri) continue;
        await new File(asset.localUri).copy(target, { overwrite: true });
      }
      uris[key] = target.uri;
    } catch (e) {
      console.warn(`Couldn't copy the ${key} lamb for widgets`, e);
    }
  }
  lambUris = uris;
  return uris;
}

/** Start of each hour from `now` until the end of tomorrow (iOS timeline entries). */
function timelineDates(now: Date) {
  const dates = [now];
  const next = new Date(now);
  next.setMinutes(0, 0, 0);
  const end = addDays(new Date(now.getFullYear(), now.getMonth(), now.getDate()), 2);
  for (next.setHours(next.getHours() + 1); next < end; next.setHours(next.getHours() + 1)) {
    dates.push(new Date(next));
  }
  return dates;
}

/** Pushes fresh data to every widget. Safe to call any time; does nothing without widgets. */
export async function updateWidgets() {
  const widgets = getWidgets();
  if (!widgets) return;
  try {
    const lambs = await copyLambs(widgets.directory);
    const all = [widgets.LambaToday, widgets.LambaVerse, widgets.LambaLock, widgets.LambaPrayer];
    if (Platform.OS === "ios") {
      const entries = timelineDates(new Date()).map((date) => ({ date, props: widgetSnapshot(date, lambs) }));
      all.forEach((w) => w?.updateTimeline(entries));
    } else {
      const props = widgetSnapshot(new Date(), lambs);
      all.forEach((w) => w?.updateSnapshot(props));
    }
  } catch (e) {
    console.warn("Couldn't update widgets", e);
  }
}

let timer: ReturnType<typeof setTimeout> | undefined;
/** Waits a moment so a burst of store changes sends one update. */
function scheduleUpdate() {
  clearTimeout(timer);
  timer = setTimeout(updateWidgets, 500);
}

let started = false;
/**
 * Call once at app start (src/app/_layout.tsx). Updates the widgets whenever progress,
 * the plan, the Bible position, prayer settings or the signed-in user change, and when the
 * app comes back to the foreground (a new day may have started).
 */
export function startWidgetSync() {
  if (started) return;
  started = true;
  try {
    if (getWidgets()) subscribeToStores();
  } catch (e) {
    console.warn("Couldn't start widget sync", e);
  }
}

function subscribeToStores() {
  const stores = [useProgress, usePreferences, useBible, usePrayer, useAuth];
  // Wait for saved data to load, so the widgets never show the fake seed for a moment.
  const loadedAll = () => stores.every((s) => s.persist.hasHydrated());
  stores.forEach((s) => {
    s.persist.onFinishHydration(() => loadedAll() && scheduleUpdate());
    s.subscribe(() => loadedAll() && scheduleUpdate());
  });
  AppState.addEventListener("change", (state) => state === "active" && scheduleUpdate());
  if (loadedAll()) scheduleUpdate();
}
