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
import { wordFor } from "@/lib/verse-of-the-day";
import { useAuth } from "@/stores/auth";
import { useBible } from "@/stores/bible";
import { usePrayer } from "@/stores/prayer";
import { usePreferences } from "@/stores/preferences";
import { useProgress } from "@/stores/progress";
import { useSermonCatalog } from "@/stores/sermon-catalog";
import { useWord } from "@/stores/word";
import type { LambaWidgetProps, LambaWidgets, WidgetMood, WidgetTask } from "@/widgets/types";

const ALL_TRACKS = tracks.map((t) => t.id as TrackId);

const LAMBS = {
  morning: require("@/assets/widgets/lamb-hello.png"),
  halfway: require("@/assets/widgets/lamb-waiting.png"),
  atRisk: require("@/assets/widgets/lamb-sad.png"),
  fullDay: require("@/assets/widgets/lamb-too-cool.png"),
  night: require("@/assets/widgets/lamb-bedtime.png"),
  verse: require("@/assets/widgets/lamb-praying.png"),
} as const;
type LambKey = keyof typeof LAMBS;

const EVENING = 17;
const NIGHT = 21;

// everything the widgets show at a moment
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
    letter: "MTWTFSS"[i],
    date: d.getDate(),
    done: dayKey(d) <= today && keepsStreak(progress, d),
    today: dayKey(d) === today,
    future: dayKey(d) > today,
  }));

  const verse = wordFor(date);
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

// join names like "Bible, prayer and sermon"
function joinNames(names: string[]) {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

let loaded: LambaWidgets | null | undefined;
// load the widget files only when the native module exists
export function getWidgets(): LambaWidgets | null {
  if (loaded !== undefined) return loaded;
  loaded = null;
  try {
    if (Platform.OS !== "ios" && Platform.OS !== "android") return null;
    if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return null;
    const jsiModules = (globalThis as { expo?: { modules?: Record<string, unknown> } }).expo?.modules;
    if (!jsiModules?.ExpoWidgets || !requireOptionalNativeModule("ExpoWidgets")) return null;
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    loaded = (require("@/widgets/widgets") as { widgets: LambaWidgets }).widgets;
  } catch (e) {
    loaded = null;
    console.warn("Widgets unavailable", e);
  }
  return loaded;
}

let lambUris: Partial<Record<LambKey, string>> | null = null;
// copy lamb pictures where widgets can read them
async function copyLambs(directory: string | null | undefined): Promise<Partial<Record<LambKey, string>>> {
  if (lambUris) return lambUris;
  if (!directory) return {};
  const uris: Partial<Record<LambKey, string>> = {};
  for (const key of Object.keys(LAMBS) as LambKey[]) {
    try {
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

// path of a lamb picture the widgets and live activities can read
export async function widgetLamb(key: LambKey) {
  const widgets = getWidgets();
  if (!widgets) return "";
  return (await copyLambs(widgets.directory))[key] ?? "";
}

// each hour from now until the end of tomorrow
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

// push fresh data to every widget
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
// update widgets after a short pause
function scheduleUpdate() {
  clearTimeout(timer);
  timer = setTimeout(updateWidgets, 500);
}

let started = false;
// keep widgets in sync with the app
export function startWidgetSync() {
  if (started) return;
  started = true;
  try {
    if (getWidgets()) subscribeToStores();
  } catch (e) {
    console.warn("Couldn't start widget sync", e);
  }
}

// update widgets when stores change
function subscribeToStores() {
  const stores = [useProgress, usePreferences, useBible, usePrayer, useAuth, useSermonCatalog, useWord];
  const loadedAll = () => stores.every((s) => s.persist.hasHydrated());
  stores.forEach((s) => {
    s.persist.onFinishHydration(() => loadedAll() && scheduleUpdate());
    s.subscribe(() => loadedAll() && scheduleUpdate());
  });
  AppState.addEventListener("change", (state) => state === "active" && scheduleUpdate());
  if (loadedAll()) scheduleUpdate();
}
