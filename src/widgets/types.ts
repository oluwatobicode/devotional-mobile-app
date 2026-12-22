export type WidgetMood = "morning" | "halfway" | "atRisk" | "fullDay" | "night";

export type WidgetTask = {
  id: "bible" | "prayer" | "sermons";
  short: string;
  title: string;
  meta: string;
  done: boolean;
  next: boolean;
  optional: boolean;
};

export type WidgetDay = {
  letter: string;
  date: number;
  done: boolean;
  today: boolean;
  future: boolean;
};

export type LambaWidgetProps = {
  mood: WidgetMood;
  streak: number;
  title: string;
  subtitle: string;
  greeting: string;
  summary: string;
  message: string;
  inline: string;
  doneCount: number;
  planCount: number;
  hoursLeft: number;
  tasks: WidgetTask[];
  week: WidgetDay[];
  nextReading: string;
  tomorrow: string;
  prayerMinutes: number;
  prayerDone: boolean;
  verseText: string;
  verseRef: string;
  lamb: string;
  verseLamb: string;
};

export type WidgetHandle = {
  updateSnapshot(props: LambaWidgetProps): void;
  updateTimeline(entries: { date: Date; props: LambaWidgetProps }[]): void;
  reload(): void;
};

export type PrayerActivityProps = {
  state: "running" | "paused" | "done";
  endsAt: number;
  totalMs: number;
  leftMs: number;
  label: string;
  lamb: string;
};

export type LiveActivityHandle<T> = {
  update(props: T, staleDate?: Date): Promise<void>;
  end(dismissalPolicy?: "default" | "immediate" | { after: Date }, props?: T): Promise<void>;
};

export type LiveActivityStarter<T> = {
  start(props: T, url?: string, staleDate?: Date): LiveActivityHandle<T>;
  getInstances(): LiveActivityHandle<T>[];
};

export type LambaWidgets = {
  LambaToday?: WidgetHandle;
  LambaVerse?: WidgetHandle;
  LambaLock?: WidgetHandle;
  LambaPrayer?: WidgetHandle;
  PrayerActivity?: LiveActivityStarter<PrayerActivityProps>;
  directory?: string | null;
};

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
