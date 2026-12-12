/**
 * iOS home screen and lock screen widgets (Figma 9.1 to 9.5), built with expo-widgets + SwiftUI.
 *
 * Read this before editing: every function marked 'widget' is turned into a string at build time
 * and runs inside the widget extension, not in the app. So inside those functions:
 * - only use components/modifiers imported from @expo/ui/swift-ui (keep their exact names, no `as`),
 * - no hooks, no imports, and nothing declared outside the function (colours live inside it),
 * - everything comes from `p` (props pushed by src/lib/widgets.ts) and `env`.
 *
 * Fonts are the system ones (rounded for headings, serif for the verse): the app's Google
 * fonts are loaded at runtime and aren't bundled into the widget extension.
 */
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
  background,
  containerBackground,
  font,
  foregroundStyle,
  frame,
  gaugeStyle,
  lineLimit,
  minimumScaleFactor,
  padding,
  resizable,
  shapes,
  strikethrough,
  strokeBorder,
  tint,
  widgetURL,
} from "@expo/ui/swift-ui/modifiers";
import { createWidget, type WidgetEnvironment, widgetsDirectory } from "expo-widgets";

import { EMPTY_WIDGET_PROPS, type LambaWidgetProps, type LambaWidgets } from "./types";

// Figma 9.1 small · 9.2 medium · 9.3 large. One widget kind; the size picks the layout.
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

  // ---------- Small (9.1) ----------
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

  // ---------- Medium (9.2) ----------
  if (family === "systemMedium") {
    // Streak at risk (evening, not done) and full day have their own layouts.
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

    // Today's plan.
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

  // ---------- Large (9.3) ----------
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

// Figma 9.2 "Verse of the day" (medium) and 9.5 "VERSE" (small).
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

// Figma 9.4: lock screen widgets are one colour, so they use shapes and numbers, not Lamb's face.
const LambaLock = (p: LambaWidgetProps, env: WidgetEnvironment) => {
  "widget";
  const family = env.widgetFamily ?? "accessoryCircular";
  const progress = p.planCount > 0 ? p.doneCount / p.planCount : 0;

  // Above the clock: a single line with the streak and the next task.
  if (family === "accessoryInline") {
    return (
      <HStack modifiers={[widgetURL("lambapp:///")]}>
        <Image systemName="flame.fill" />
        <Text>{p.inline}</Text>
      </HStack>
    );
  }

  // 3 · Today card: what's next and how much time is left.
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

  // 1 · Streak ring: flame and streak number; the ring fills as today's tracks get done.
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

// Figma 9.4 · 2 · Prayer ring: today's progress (like 1 of 2 done) with the prayer hands.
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

// Only ever loaded through getWidgets() in src/lib/widgets.ts, never imported directly.
export const widgets: LambaWidgets = {
  directory: widgetsDirectory,
  LambaToday: createWidget("LambaToday", LambaToday, EMPTY_WIDGET_PROPS),
  LambaVerse: createWidget("LambaVerse", LambaVerse, EMPTY_WIDGET_PROPS),
  LambaLock: createWidget("LambaLock", LambaLock, EMPTY_WIDGET_PROPS),
  LambaPrayer: createWidget("LambaPrayer", LambaPrayer, EMPTY_WIDGET_PROPS),
};
