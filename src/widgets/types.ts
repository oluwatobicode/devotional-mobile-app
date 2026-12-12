/**
 * What the home screen and lock screen widgets show. The app works these out (src/lib/widgets.ts)
 * and hands them over; the widget code itself can't read stores or do any maths beyond picking
 * a layout, because it runs in a separate tiny runtime inside the widget extension.
 */

/** Lamb's mood. Figma 9.1: morning, afternoon half done, evening nothing done, full day, night. */
export type WidgetMood = "morning" | "halfway" | "atRisk" | "fullDay" | "night";

export type WidgetTask = {
  id: "bible" | "prayer" | "sermons";
  /** Medium widget: "Genesis 3", "Pray 15 min", "Sermon · optional". */
  short: string;
  /** Large widget row title: "Genesis 3", "Prayer time", "Watch a sermon". */
  title: string;
  /** Large widget row subtitle: "Bible · 5 min", "15 min · tap to start", "Optional". */
  meta: string;
  done: boolean;
  /** The first task in the plan that isn't done yet. */
  next: boolean;
  /** Not in the daily plan (still shown, greyed). */
  optional: boolean;
};

/** One day of the Monday to Sunday strip. */
export type WidgetDay = {
  /** "M", "T", "W"… */
  letter: string;
  /** Day of the month. */
  date: number;
  /** Kept the streak (complete or covered by a grace day). */
  done: boolean;
  today: boolean;
  /** After today. */
  future: boolean;
};

export type LambaWidgetProps = {
  mood: WidgetMood;
  streak: number;
  /** Small widget headline: "Good morning, Tolu", "Prayer waiting", "Lamb misses you"… */
  title: string;
  /** Small widget line under it: "Genesis 3 is ready", "1 of 2 done · 3 h left"… */
  subtitle: string;
  /** Large widget: "Hey, Tolu!" or "Full day, Tolu!" at night. */
  greeting: string;
  /** Large widget, under the greeting: "1 of 2 done · keep going". */
  summary: string;
  /** Medium "streak at risk" / "full day" body text. */
  message: string;
  /** Lock screen inline: "12-day streak · Pray next". */
  inline: string;
  doneCount: number;
  planCount: number;
  /** Hours until midnight, for "3 h left". */
  hoursLeft: number;
  tasks: WidgetTask[];
  week: WidgetDay[];
  /** The chapter to read next: "Genesis 3". */
  nextReading: string;
  /** Large night widget: "Tomorrow: Genesis 4". */
  tomorrow: string;
  prayerMinutes: number;
  prayerDone: boolean;
  verseText: string;
  verseRef: string;
  /** file:// URI of the lamb picture for this mood, or "" until the pictures are copied. */
  lamb: string;
  /** file:// URI of the praying lamb (verse widget), or "". */
  verseLamb: string;
};

/**
 * The parts of an expo-widgets `Widget` the app uses. Written out here instead of imported, so
 * this file never pulls in expo-widgets (it throws at import time in Expo Go).
 */
export type WidgetHandle = {
  updateSnapshot(props: LambaWidgetProps): void;
  updateTimeline(entries: { date: Date; props: LambaWidgetProps }[]): void;
  reload(): void;
};

/** What one platform file exports. Android has no lock screen widgets. */
export type LambaWidgets = {
  LambaToday?: WidgetHandle;
  LambaVerse?: WidgetHandle;
  LambaLock?: WidgetHandle;
  LambaPrayer?: WidgetHandle;
  /** expo-widgets' `widgetsDirectory`: a file:// folder the widgets can read (lamb pictures). */
  directory?: string | null;
};

/** Shown before the app has pushed real data (e.g. right after install). */
export const EMPTY_WIDGET_PROPS: LambaWidgetProps = {
  mood: "morning",
  streak: 0,
  title: "Open Lamba",
  subtitle: "to start today",
  greeting: "Hey there!",
  summary: "Open Lamba to start today",
  message: "Open Lamba to start today.",
  inline: "Open Lamba to start today",
  doneCount: 0,
  planCount: 0,
  hoursLeft: 0,
  tasks: [],
  week: [],
  nextReading: "",
  tomorrow: "",
  prayerMinutes: 0,
  prayerDone: false,
  verseText: "Thy word is a lamp unto my feet, and a light unto my path.",
  verseRef: "Psalm 119:105",
  lamb: "",
  verseLamb: "",
};
