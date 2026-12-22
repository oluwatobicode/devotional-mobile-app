import {
  AccessoryWidgetBackground,
  Gauge,
  HStack,
  Image,
  ProgressView,
  Spacer,
  Text,
  VStack,
  ZStack,
} from "@expo/ui/swift-ui";
import {
  activityBackgroundTint,
  background,
  containerBackground,
  font,
  foregroundStyle,
  frame,
  gaugeStyle,
  lineLimit,
  minimumScaleFactor,
  monospacedDigit,
  padding,
  resizable,
  shapes,
  strikethrough,
  strokeBorder,
  tint,
  widgetURL,
} from "@expo/ui/swift-ui/modifiers";
import {
  createLiveActivity,
  createWidget,
  type LiveActivityEnvironment,
  type WidgetEnvironment,
  widgetsDirectory,
} from "expo-widgets";

import { EMPTY_WIDGET_PROPS, type LambaWidgetProps, type LambaWidgets, type PrayerActivityProps } from "./types";

// today widget, layout picked by size
const LambaToday = (p: LambaWidgetProps, env: WidgetEnvironment) => {
  "widget";
  const C = {
    card: "#FFFFFF",
    ink: "#1D1D1B",
    sub: "#5F5E57",
    prayerTint: "#FCE7C4",
    orangeText: "#96500D",
    green: "#357A48",
    greenSoft: "#DCEBD9",
    onDark: "#FFFFFF",
    night: "#233047",
    nightCard: "#4A566B",
    nightText: "#DCE6F7",
    muted: "#EDEADB",
    rowDone: "#F3F0E0",
    border: "#E4E0CC",
    prayer: "#F0A030",
    warn: "#A4570E",
    greenLine: "#A8CDA8",
    sermon: "#6B5BD6",
  };
  const family = env.widgetFamily ?? "systemSmall";
  const dark = p.mood === "fullDay" || p.mood === "night";
  const bg =
    p.mood === "fullDay" ? C.green : p.mood === "night" ? C.night : p.mood === "atRisk" ? C.prayerTint : C.card;
  const ink = dark ? C.onDark : C.ink;
  const sub = p.mood === "night" ? C.nightText : dark ? C.onDark : p.mood === "atRisk" ? C.orangeText : C.sub;
  const flameColor = p.mood === "atRisk" ? "#E0601B" : C.prayer;

  const lamb = (w: number, h: number) =>
    p.lamb ? (
      <Image uiImage={p.lamb} modifiers={[resizable(), frame({ width: w, height: h })]} />
    ) : (
      <Spacer modifiers={[frame({ width: w, height: h })]} />
    );
  const flame = (size: number) => <Image systemName="flame.fill" size={size} color={flameColor} />;
  const pill = (label: string) => (
    <HStack
      spacing={4}
      modifiers={[
        padding({ horizontal: 12, vertical: 6 }),
        background(C.ink, shapes.capsule()),
      ]}
    >
      <Text modifiers={[font({ size: 12, weight: "semibold" }), foregroundStyle(C.onDark)]}>{label}</Text>
      <Image systemName="chevron.right" size={10} color={C.onDark} />
    </HStack>
  );
  const taskIcon = (id: string, done: boolean, size: number) =>
    done ? (
      <Image systemName="checkmark.circle.fill" size={size} color={C.green} />
    ) : id === "prayer" ? (
      <Image systemName="hands.and.sparkles" size={size - 2} color={C.warn} />
    ) : id === "sermons" ? (
      <Image systemName="play.circle" size={size} color={C.sermon} />
    ) : (
      <Image systemName="book.closed" size={size - 2} color={C.green} />
    );
  const weekStrip = (night: boolean) => (
    <HStack spacing={0}>
      {p.week.map((d, i) => (
        <VStack
          key={i}
          spacing={0}
          modifiers={[
            frame({ width: 44, height: 44 }),
            background(
              d.today && !d.done
                ? night
                  ? C.nightCard
                  : C.ink
                : d.done
                  ? night
                    ? C.green
                    : C.greenSoft
                  : night
                    ? C.night
                    : C.card,
              shapes.circle(),
            ),
            frame({ maxWidth: 1000 }),
          ]}
        >
          <Text
            modifiers={[
              font({ size: 9, weight: "semibold" }),
              foregroundStyle(night || (d.today && !d.done) ? C.onDark : C.ink),
            ]}
          >
            {d.letter}
          </Text>
          <Text
            modifiers={[
              font({ size: 14, weight: "bold" }),
              foregroundStyle(night || (d.today && !d.done) ? C.onDark : C.ink),
            ]}
          >
            {String(d.date)}
          </Text>
        </VStack>
      ))}
    </HStack>
  );

  if (family === "systemSmall") {
    return (
      <ZStack
        alignment="bottomTrailing"
        modifiers={[containerBackground(bg, "widget"), widgetURL("lambapp:///")]}
      >
        <VStack
          alignment="leading"
          spacing={6}
          modifiers={[padding({ all: 14 }), frame({ maxWidth: 1000, maxHeight: 1000, alignment: "topLeading" })]}
        >
          <HStack spacing={4}>
            {flame(18)}
            <Text modifiers={[font({ size: 20, weight: "heavy", design: "rounded" }), foregroundStyle(ink)]}>
              {String(p.streak)}
            </Text>
            {p.mood === "night" ? <Spacer /> : null}
            {p.mood === "night" ? <Image systemName="moon.stars" size={18} color="#F5C56B" /> : null}
          </HStack>
          <Text
            modifiers={[
              font({ size: 15, weight: "bold" }),
              foregroundStyle(ink),
              lineLimit(3),
              frame({ maxWidth: 100, alignment: "leading" }),
            ]}
          >
            {p.title}
          </Text>
          <Text
            modifiers={[
              font({ size: 11 }),
              foregroundStyle(sub),
              lineLimit(2),
              frame({ maxWidth: 86, alignment: "leading" }),
            ]}
          >
            {p.subtitle}
          </Text>
        </VStack>
        <HStack modifiers={[padding({ trailing: 2, bottom: 2 })]}>{lamb(78, 85)}</HStack>
      </ZStack>
    );
  }

  if (family === "systemMedium") {
    if (p.mood === "atRisk" || dark) {
      return (
        <HStack
          spacing={12}
          modifiers={[
            padding({ all: 12 }),
            containerBackground(bg, "widget"),
            widgetURL("lambapp:///"),
          ]}
        >
          {lamb(116, 126)}
          <VStack alignment="leading" spacing={6} modifiers={[frame({ maxWidth: 1000, alignment: "leading" })]}>
            {p.mood === "atRisk" ? (
              <HStack spacing={4}>
                {flame(14)}
                <Text modifiers={[font({ size: 14, weight: "bold" }), foregroundStyle(C.orangeText)]}>
                  {`${p.streak} days at risk`}
                </Text>
              </HStack>
            ) : (
              <HStack spacing={6}>
                {flame(20)}
                <Text modifiers={[font({ size: 22, weight: "heavy", design: "rounded" }), foregroundStyle(ink)]}>
                  {`${p.streak} days`}
                </Text>
              </HStack>
            )}
            {p.mood === "atRisk" ? (
              <Text
                modifiers={[
                  font({ size: 20, weight: "heavy", design: "rounded" }),
                  foregroundStyle(C.ink),
                  lineLimit(1),
                  minimumScaleFactor(0.8),
                ]}
              >
                {p.title}
              </Text>
            ) : null}
            <Text modifiers={[font({ size: p.mood === "atRisk" ? 12 : 13 }), foregroundStyle(ink), lineLimit(2)]}>
              {p.message}
            </Text>
            {p.mood === "atRisk" ? (
              pill(p.nextReading ? "Read now" : "Open Lamba")
            ) : (
              <HStack spacing={6}>
                {p.week.map((d, i) => (
                  <VStack key={i} spacing={3}>
                    {d.done ? (
                      <ZStack modifiers={[frame({ width: 22, height: 22 }), background(C.card, shapes.circle())]}>
                        <Image systemName="checkmark" size={10} color={C.green} />
                      </ZStack>
                    ) : (
                      <ZStack
                        modifiers={[
                          frame({ width: 22, height: 22 }),
                          strokeBorder({
                            content: C.greenLine,
                            shape: "circle",
                            style: { lineWidth: 1, dash: [3, 2] },
                          }),
                        ]}
                      >
                        <Text>{""}</Text>
                      </ZStack>
                    )}
                    <Text modifiers={[font({ size: 10 }), foregroundStyle(C.onDark)]}>{d.letter}</Text>
                  </VStack>
                ))}
              </HStack>
            )}
          </VStack>
        </HStack>
      );
    }

    return (
      <HStack
        spacing={10}
        modifiers={[padding({ all: 10 }), containerBackground(C.card, "widget"), widgetURL("lambapp:///")]}
      >
        <ZStack
          modifiers={[
            frame({ width: 120, height: 140 }),
            background(C.prayerTint, shapes.roundedRectangle({ cornerRadius: 18 })),
          ]}
        >
          {lamb(108, 118)}
        </ZStack>
        <VStack alignment="leading" spacing={7} modifiers={[frame({ maxWidth: 1000, alignment: "leading" })]}>
          <HStack spacing={4}>
            <Text modifiers={[font({ size: 17, weight: "heavy", design: "rounded" }), foregroundStyle(C.ink)]}>
              Today
            </Text>
            <Spacer />
            {flame(14)}
            <Text modifiers={[font({ size: 14, weight: "bold" }), foregroundStyle(C.ink)]}>{String(p.streak)}</Text>
          </HStack>
          {p.tasks.map((t) => (
            <HStack key={t.id} spacing={8}>
              {taskIcon(t.id, t.done, 18)}
              <Text
                modifiers={[
                  font({ size: 13, weight: t.next ? "semibold" : "regular" }),
                  foregroundStyle(t.done || t.optional ? C.sub : C.ink),
                  strikethrough({ isActive: t.done, pattern: "solid" }),
                  lineLimit(1),
                ]}
              >
                {t.short}
              </Text>
              <Spacer />
              {t.next ? (
                <Text modifiers={[font({ size: 11, weight: "semibold" }), foregroundStyle(C.warn)]}>Next</Text>
              ) : null}
            </HStack>
          ))}
          <ProgressView
            value={p.planCount > 0 ? p.doneCount / p.planCount : 0}
            modifiers={[tint(C.prayer)]}
          />
        </VStack>
      </HStack>
    );
  }

  if (p.mood === "night" || p.mood === "fullDay") {
    const stat = (value: string, label: string) => (
      <VStack
        spacing={2}
        modifiers={[
          padding({ vertical: 10 }),
          frame({ maxWidth: 1000 }),
          background(p.mood === "night" ? C.nightCard : "#2B6A3D", shapes.roundedRectangle({ cornerRadius: 14 })),
        ]}
      >
        <Text modifiers={[font({ size: 17, weight: "heavy", design: "rounded" }), foregroundStyle(C.onDark)]}>
          {value}
        </Text>
        <Text modifiers={[font({ size: 11 }), foregroundStyle(C.nightText)]}>{label}</Text>
      </VStack>
    );
    return (
      <VStack
        alignment="leading"
        spacing={12}
        modifiers={[padding({ all: 16 }), containerBackground(bg, "widget"), widgetURL("lambapp:///")]}
      >
        <HStack spacing={8}>
          {lamb(110, 112)}
          <VStack alignment="leading" spacing={4}>
            <Text modifiers={[font({ size: 20, weight: "heavy", design: "rounded" }), foregroundStyle(C.onDark)]}>
              {p.greeting}
            </Text>
            <Text modifiers={[font({ size: 12 }), foregroundStyle(C.nightText)]}>{p.message}</Text>
          </VStack>
          <Spacer />
        </HStack>
        <HStack spacing={10}>
          {stat(String(p.streak), "day streak")}
          {stat(`${p.doneCount}/${p.planCount}`, "done today")}
          {stat(p.prayerDone ? `${p.prayerMinutes}m` : "–", "in prayer")}
        </HStack>
        {weekStrip(true)}
        {p.tomorrow ? (
          <HStack spacing={8}>
            <Image systemName="book.closed" size={14} color={C.nightText} />
            <Text modifiers={[font({ size: 13 }), foregroundStyle(C.nightText)]}>{p.tomorrow}</Text>
          </HStack>
        ) : null}
        <Spacer />
      </VStack>
    );
  }

  return (
    <VStack
      alignment="leading"
      spacing={10}
      modifiers={[padding({ all: 16 }), containerBackground(C.card, "widget"), widgetURL("lambapp:///")]}
    >
      <HStack spacing={10}>
        <ZStack
          modifiers={[
            frame({ width: 64, height: 64 }),
            background(C.prayerTint, shapes.roundedRectangle({ cornerRadius: 14 })),
          ]}
        >
          {lamb(56, 61)}
        </ZStack>
        <VStack alignment="leading" spacing={2}>
          <Text modifiers={[font({ size: 18, weight: "heavy", design: "rounded" }), foregroundStyle(C.ink)]}>
            {p.greeting}
          </Text>
          <Text modifiers={[font({ size: 12 }), foregroundStyle(C.sub)]}>{p.summary}</Text>
        </VStack>
        <Spacer />
        <HStack
          spacing={4}
          modifiers={[padding({ horizontal: 10, vertical: 6 }), background(C.ink, shapes.capsule())]}
        >
          {flame(14)}
          <Text modifiers={[font({ size: 14, weight: "bold" }), foregroundStyle(C.onDark)]}>{String(p.streak)}</Text>
        </HStack>
      </HStack>
      {weekStrip(false)}
      {p.tasks.map((t) => (
        <HStack
          key={t.id}
          spacing={10}
          modifiers={[
            padding({ horizontal: 12, vertical: 10 }),
            t.done
              ? background(C.rowDone, shapes.roundedRectangle({ cornerRadius: 14 }))
              : strokeBorder({ content: C.border, shape: "roundedRectangle", cornerRadius: 14 }),
          ]}
        >
          {taskIcon(t.id, t.done, 20)}
          <VStack alignment="leading" spacing={1}>
            <Text
              modifiers={[
                font({ size: 13, weight: "semibold" }),
                foregroundStyle(t.done ? C.sub : C.ink),
                strikethrough({ isActive: t.done, pattern: "solid" }),
              ]}
            >
              {t.title}
            </Text>
            <Text modifiers={[font({ size: 11 }), foregroundStyle(C.sub)]}>{t.meta}</Text>
          </VStack>
          <Spacer />
          {t.next ? (
            <Text modifiers={[font({ size: 11, weight: "semibold" }), foregroundStyle(C.warn)]}>Next</Text>
          ) : t.done ? null : (
            <Image systemName="chevron.right" size={12} color={C.sub} />
          )}
        </HStack>
      ))}
      <Spacer />
    </VStack>
  );
};

// verse of the day widget
const LambaVerse = (p: LambaWidgetProps, env: WidgetEnvironment) => {
  "widget";
  const C = { card: "#FFFFFF", ink: "#1D1D1B", sub: "#5F5E57", green: "#357A48", onDark: "#FFFFFF" };
  const small = env.widgetFamily === "systemSmall";
  const lamb = (w: number, h: number) =>
    p.verseLamb ? (
      <Image uiImage={p.verseLamb} modifiers={[resizable(), frame({ width: w, height: h })]} />
    ) : (
      <Spacer modifiers={[frame({ width: w, height: h })]} />
    );
  const label = (
    <HStack spacing={6}>
      <Image systemName="book.closed" size={12} color={C.green} />
      <Text modifiers={[font({ size: 11, weight: "semibold" }), foregroundStyle(C.green)]}>
        {small ? "VERSE" : "VERSE OF THE DAY"}
      </Text>
    </HStack>
  );

  if (small) {
    return (
      <ZStack
        alignment="bottomTrailing"
        modifiers={[containerBackground(C.card, "widget"), widgetURL("lambapp:///verse-of-the-day")]}
      >
        <VStack
          alignment="leading"
          spacing={6}
          modifiers={[padding({ all: 14 }), frame({ maxWidth: 1000, maxHeight: 1000, alignment: "topLeading" })]}
        >
          {label}
          <Text modifiers={[font({ size: 14, design: "serif" }), foregroundStyle(C.ink), lineLimit(3)]}>
            {`“${p.verseText}”`}
          </Text>
          <Text modifiers={[font({ size: 10 }), foregroundStyle(C.sub)]}>{p.verseRef}</Text>
        </VStack>
        <HStack modifiers={[padding({ trailing: 4, bottom: 4 })]}>{lamb(60, 66)}</HStack>
      </ZStack>
    );
  }

  return (
    <HStack
      spacing={8}
      modifiers={[
        padding({ all: 16 }),
        containerBackground(C.card, "widget"),
        widgetURL("lambapp:///verse-of-the-day"),
      ]}
    >
      <VStack alignment="leading" spacing={8} modifiers={[frame({ maxWidth: 1000, alignment: "leading" })]}>
        {label}
        <Text
          modifiers={[
            font({ size: 15, design: "serif" }),
            foregroundStyle(C.ink),
            lineLimit(3),
            minimumScaleFactor(0.85),
          ]}
        >
          {`“${p.verseText}”`}
        </Text>
        <Text modifiers={[font({ size: 12 }), foregroundStyle(C.sub)]}>{`${p.verseRef} (KJV)`}</Text>
        {p.nextReading ? (
          <HStack
            spacing={4}
            modifiers={[padding({ horizontal: 12, vertical: 6 }), background(C.ink, shapes.capsule())]}
          >
            <Text modifiers={[font({ size: 12, weight: "semibold" }), foregroundStyle(C.onDark)]}>
              {`Read ${p.nextReading}`}
            </Text>
            <Image systemName="chevron.right" size={10} color={C.onDark} />
          </HStack>
        ) : null}
      </VStack>
      {lamb(96, 105)}
    </HStack>
  );
};

// lock screen widgets
const LambaLock = (p: LambaWidgetProps, env: WidgetEnvironment) => {
  "widget";
  const family = env.widgetFamily ?? "accessoryCircular";
  const progress = p.planCount > 0 ? p.doneCount / p.planCount : 0;

  if (family === "accessoryInline") {
    return (
      <HStack modifiers={[widgetURL("lambapp:///")]}>
        <Image systemName="flame.fill" />
        <Text>{p.inline}</Text>
      </HStack>
    );
  }

  if (family === "accessoryRectangular") {
    return (
      <VStack
        alignment="leading"
        spacing={4}
        modifiers={[padding({ horizontal: 10, vertical: 6 }), containerBackground("clear", "widget"), widgetURL("lambapp:///")]}
      >
        <HStack spacing={6}>
          <Image systemName={p.mood === "fullDay" || p.mood === "night" ? "checkmark.circle.fill" : "hands.and.sparkles"} size={13} />
          <Text modifiers={[font({ size: 14, weight: "semibold" }), lineLimit(1)]}>{p.title}</Text>
        </HStack>
        <ProgressView value={progress} />
        <Text modifiers={[font({ size: 12 }), lineLimit(1)]}>
          {p.planCount > 0 ? `${p.doneCount} of ${p.planCount} done · ${p.hoursLeft} h left` : p.subtitle}
        </Text>
      </VStack>
    );
  }

  return (
    <ZStack modifiers={[containerBackground("clear", "widget"), widgetURL("lambapp:///")]}>
      <AccessoryWidgetBackground />
      <Gauge value={progress} modifiers={[gaugeStyle("circularCapacity")]}>
        <Text>{""}</Text>
      </Gauge>
      <VStack spacing={0}>
        <Image systemName="flame.fill" size={14} />
        <Text modifiers={[font({ size: 16, weight: "bold", design: "rounded" })]}>{String(p.streak)}</Text>
      </VStack>
    </ZStack>
  );
};

// prayer ring lock screen widget
const LambaPrayer = (p: LambaWidgetProps) => {
  "widget";
  const progress = p.planCount > 0 ? p.doneCount / p.planCount : 0;
  return (
    <ZStack modifiers={[containerBackground("clear", "widget"), widgetURL("lambapp:///prayer/session")]}>
      <AccessoryWidgetBackground />
      <Gauge value={progress} modifiers={[gaugeStyle("circularCapacity")]}>
        <Text>{""}</Text>
      </Gauge>
      <VStack spacing={0}>
        <Image systemName="hands.and.sparkles" size={13} />
        <Text modifiers={[font({ size: 13, weight: "bold", design: "rounded" })]}>
          {`${p.doneCount}/${p.planCount}`}
        </Text>
      </VStack>
    </ZStack>
  );
};

// prayer timer on the lock screen and dynamic island
const PrayerActivity = (p: PrayerActivityProps, env: LiveActivityEnvironment) => {
  "widget";
  const dark = env.colorScheme === "dark";
  const bg = dark ? "#1D1D1B" : "#FFFFFF";
  const ink = dark ? "#FFFFFF" : "#1D1D1B";
  const sub = dark ? "#C9C6B8" : "#5F5E57";
  const orange = "#F0A030";
  const green = "#357A48";
  const timeUp = (p.state === "running" && env.isStale === true) || (p.state === "paused" && p.leftMs <= 0);
  const done = p.state === "done";
  const range = { lower: new Date(p.endsAt - p.totalMs), upper: new Date(p.endsAt) };
  const seconds = Math.max(0, Math.ceil(p.leftMs / 1000));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const sec = String(seconds % 60).padStart(2, "0");
  const pausedClock = h > 0 ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
  const title = done ? "Amen 🙏" : timeUp ? "Time's up" : p.state === "paused" ? "Prayer paused" : "Prayer time";
  const detail = done ? "Prayer time finished" : timeUp ? "Tap to finish with Amen" : p.label;
  const figure = (size: number) =>
    p.lamb ? (
      <Image uiImage={p.lamb} modifiers={[resizable(), frame({ width: size, height: size })]} />
    ) : (
      <Image systemName="hands.and.sparkles.fill" size={size * 0.6} color={orange} />
    );
  const clock = (size: number, color: string) => {
    const style = [font({ size, weight: "bold" as const, design: "rounded" as const }), monospacedDigit(), foregroundStyle(color)];
    if (done) return <Image systemName="checkmark.circle.fill" size={size} color={green} />;
    if (timeUp) return <Text modifiers={style}>0:00</Text>;
    if (p.state === "running") return <Text timerInterval={range} countsDown modifiers={style} />;
    return <Text modifiers={style}>{pausedClock}</Text>;
  };
  const bar =
    p.state === "running" && !timeUp ? (
      <ProgressView timerInterval={range} countsDown={false} modifiers={[tint(orange)]}>
        <Text>{""}</Text>
      </ProgressView>
    ) : (
      <ProgressView value={done || timeUp ? 1 : 1 - p.leftMs / p.totalMs} modifiers={[tint(done ? green : orange)]} />
    );

  return {
    banner: (
      <VStack spacing={10} modifiers={[padding({ all: 16 }), activityBackgroundTint(bg)]}>
        <HStack spacing={12}>
          {figure(46)}
          <VStack alignment="leading" spacing={2}>
            <Text modifiers={[font({ size: 16, weight: "bold" }), foregroundStyle(ink)]}>{title}</Text>
            <Text modifiers={[font({ size: 13 }), foregroundStyle(sub), lineLimit(1)]}>{detail}</Text>
          </VStack>
          <Spacer />
          {clock(30, ink)}
        </HStack>
        {bar}
      </VStack>
    ),
    compactLeading: <Image systemName="hands.and.sparkles.fill" size={14} color={orange} />,
    compactTrailing: (
      <HStack modifiers={[frame({ maxWidth: 56, alignment: "trailing" })]}>{clock(14, orange)}</HStack>
    ),
    minimal: <Image systemName="hands.and.sparkles.fill" size={13} color={orange} />,
    expandedLeading: <HStack modifiers={[padding({ leading: 4 })]}>{figure(40)}</HStack>,
    expandedCenter: (
      <Text modifiers={[font({ size: 15, weight: "semibold" }), foregroundStyle("#FFFFFF")]}>{title}</Text>
    ),
    expandedTrailing: <HStack modifiers={[padding({ trailing: 4 })]}>{clock(24, "#FFFFFF")}</HStack>,
    expandedBottom: (
      <VStack spacing={6} modifiers={[padding({ horizontal: 8 })]}>
        <Text modifiers={[font({ size: 13 }), foregroundStyle("#C9C6B8"), lineLimit(1)]}>{detail}</Text>
        {bar}
      </VStack>
    ),
  };
};

export const widgets: LambaWidgets = {
  directory: widgetsDirectory,
  LambaToday: createWidget("LambaToday", LambaToday, EMPTY_WIDGET_PROPS),
  LambaVerse: createWidget("LambaVerse", LambaVerse, EMPTY_WIDGET_PROPS),
  LambaLock: createWidget("LambaLock", LambaLock, EMPTY_WIDGET_PROPS),
  LambaPrayer: createWidget("LambaPrayer", LambaPrayer, EMPTY_WIDGET_PROPS),
  PrayerActivity: createLiveActivity("PrayerActivity", PrayerActivity),
};
