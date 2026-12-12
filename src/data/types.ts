import quietTimes from "./quiet-times.json";
import tracks from "./tracks.json";

export type Track = (typeof tracks)[number];
export type TrackId = "bible" | "prayer" | "sermons";
export type QuietTime = (typeof quietTimes)[number];
export type QuietTimeId = "morning" | "afternoon" | "evening";
