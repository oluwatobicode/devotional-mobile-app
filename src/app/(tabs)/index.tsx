import { router } from "expo-router";
import { useEffect } from "react";
import { Text, View } from "react-native";

import { OfflinePill } from "@/components/states/Offline";
import { TodaySkeleton } from "@/components/states/skeletons";
import { TabScreen } from "@/components/TabScreen";
import { BellButton } from "@/components/today/BellButton";
import { ChallengeCard } from "@/components/today/ChallengeCard";
import { DayOnePill, FirstDay } from "@/components/today/FirstDay";
import { PlanCard } from "@/components/today/PlanCard";
import { StreakPill } from "@/components/today/StreakPill";
import { type TaskStatus, TaskCard } from "@/components/today/TaskCard";
import { VerseCard } from "@/components/today/VerseCard";
import { WeekStrip } from "@/components/today/WeekStrip";
import today from "@/data/today.json";
import tracks from "@/data/tracks.json";
import type { TrackId } from "@/data/types";
import verses from "@/data/verses.json";
import { addDays, dayKey, dayOfYear } from "@/lib/dates";
import { graceDaysLeft, isDayComplete, missedYesterday } from "@/lib/progress";
import { useAskForReminders } from "@/hooks/useAskForReminders";
import { useActivePlan } from "@/hooks/useActivePlan";
import { useTodaysSermon } from "@/hooks/sermons/useSermonList";
import { useCompleteTask } from "@/hooks/useCompleteTask";
import { useHydrated } from "@/hooks/useHydrated";
import { useStreak } from "@/hooks/useStreak";
import { useIsOnline } from "@/hooks/useIsOnline";
import { chapterHref, chapterName, readingMinutes } from "@/lib/bible";
import { formatMinutes } from "@/lib/duration";
import { dayName } from "@/lib/plans";
import { sermonHref, sermonLength } from "@/lib/sermons";
import { useAuth } from "@/stores/auth";
import { useBible } from "@/stores/bible";
import { usePrayer } from "@/stores/prayer";
import { usePreferences } from "@/stores/preferences";
import { useProgress } from "@/stores/progress";
import { useSync } from "@/stores/sync";

const ALL_TRACKS = tracks.map((t) => t.id as TrackId);

// today page
export default function TodayScreen() {
  const name = useAuth((s) => s.user?.name ?? "");
  const plan = usePreferences((s) => s.tracks);
  const done = useProgress((s) => s.done);
  const graceUsed = useProgress((s) => s.graceUsed);
  const toggleDone = useProgress((s) => s.toggleDone);
  const spendGraceDay = useProgress((s) => s.spendGraceDay);
  const prayerMinutes = usePrayer((s) => s.settings.minutes);
  const completeTask = useCompleteTask();
  const reading = useBible((s) => s.current);
  const online = useIsOnline();
  const ready = useHydrated(useProgress, usePreferences, useAuth);
  const activePlan = useActivePlan();
  const synced = useSync((s) => s.ready);

  const now = new Date();
  const doneToday = done[dayKey(now)] ?? [];
  const progress = { done, plan, graceUsed };
  const streak = useStreak(progress, now);
  const verse = verses[dayOfYear(now) % verses.length];

  const planTracks = ALL_TRACKS.filter((id) => plan.includes(id));
  const upNext = planTracks.find((id) => !doneToday.includes(id));
  // status of a task
  const statusOf = (id: TrackId): TaskStatus =>
    doneToday.includes(id) ? "done" : id === upNext ? "up-next" : "todo";
  const optionalTracks = ALL_TRACKS.filter((id) => !plan.includes(id));

  useAskForReminders();

  useEffect(() => {
    if (!synced) return;
    const date = new Date();
    if (missedYesterday({ done, plan, graceUsed }, date) && graceDaysLeft(graceUsed, date) > 0) {
      spendGraceDay(dayKey(addDays(date, -1)));
      router.push("/missed-day");
    }
  }, [synced, done, plan, graceUsed, spendGraceDay]);

  const sermon = useTodaysSermon(now);
  // open or tick a task
  const onTask = (id: TrackId) => {
    if (id === "bible") return router.push(chapterHref(reading));
    if (id === "sermons") return router.push(sermonHref(sermon.id));
    if (id === "prayer") return router.push("/prayer/session");
    if (doneToday.includes(id)) return toggleDone(id);
    if (completeTask(id)) router.push("/full-day");
  };

  // title of a task
  const titleOf = (id: TrackId) =>
    id === "bible" ? `Read ${chapterName(reading)}` : id === "sermons" ? `Watch ${sermon.title}` : today[id].title;
  const isFirstDay = Object.values(done).every((tracks) => tracks.length === 0);
  // first-day detail of a task
  const firstDayDetail = (id: TrackId) =>
    id === "bible"
      ? `Bible · about ${readingMinutes(reading)} min`
      : id === "prayer"
        ? "Prayer · a gentle start"
        : "Sermons · whenever you like";

  // meta text of a task
  const metaOf = (id: TrackId) =>
    id === "prayer"
      ? formatMinutes(prayerMinutes)
      : id === "bible"
        ? `about ${readingMinutes(reading)} min`
        : sermonLength(sermon.duration);

  if (!ready) return <TodaySkeleton />;

  if (isFirstDay) {
    return (
      <TabScreen>
        {online ? null : <OfflinePill />}
        <View className="flex-row items-center gap-sm">
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
            className="flex-1 font-display text-display-l text-text-primary"
          >
            Hey, {name.split(" ")[0] || "friend"}!
          </Text>
          <DayOnePill />
        </View>
        <WeekStrip today={now} progress={progress} />
        <FirstDay
          tasks={planTracks.map((id) => ({
            track: id,
            title:
              id === "prayer" ? `Pray for ${formatMinutes(prayerMinutes)}` : id === "sermons" ? "Watch a sermon" : titleOf(id),
            detail: firstDayDetail(id),
            onPress: () => onTask(id),
          }))}
        />
      </TabScreen>
    );
  }

  return (
    <TabScreen>
      {online ? null : <OfflinePill />}
      <View className="flex-row items-center gap-sm">
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          className="flex-1 font-display text-display-l text-text-primary"
        >
          Hey, {name.split(" ")[0] || "friend"}!
        </Text>
        <StreakPill days={streak} />
        <BellButton unread />
      </View>

      <WeekStrip today={now} progress={progress} />

      <VerseCard verse={verse} />

      {activePlan && !activePlan.finished ? (
        <PlanCard
          plan={{
            title: activePlan.plan.title,
            totalDays: activePlan.plan.days.length,
            currentDay: activePlan.day,
            todayReading: dayName(activePlan.plan.days[activePlan.day - 1]),
          }}
          onPress={() => router.push({ pathname: "/bible/plans/[id]", params: { id: activePlan.plan.id } })}
        />
      ) : null}

      {planTracks.map((id) => (
        <TaskCard
          key={id}
          track={id}
          title={titleOf(id)}
          meta={metaOf(id)}
          status={statusOf(id)}
          onPress={() => onTask(id)}
        />
      ))}

      {optionalTracks.map((id) => (
        <TaskCard
          key={id}
          track={id}
          title={titleOf(id)}
          status="optional"
          onPress={() =>
            id === "bible"
              ? router.push(chapterHref(reading))
              : router.push(id === "sermons" ? sermonHref(sermon.id) : "/library")
          }
        />
      ))}

      <ChallengeCard
        challenge={today.challenge}
        onPress={() => router.push(`/circles/${today.challenge.circleId}`)}
      />

      {isDayComplete(done, plan, now) ? (
        <Text className="text-center font-sans text-caption text-text-secondary">
          {"All done for today. See you tomorrow!"}
        </Text>
      ) : null}
    </TabScreen>
  );
}
