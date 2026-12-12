/**
 * Android home screen widgets (Figma 9.2 medium + 9.5 verse), built with expo-widgets + Jetpack
 * Compose (Glance). Android has no lock screen widgets, and it doesn't tell the widget its size,
 * so each widget has one layout: Today is the 4×2 medium card, Verse is a 2×2 square.
 *
 * Same rules as widgets.ios.tsx: each 'widget' function runs in a separate runtime. Only use the
 * Compose components/modifiers Android widgets support (Box, Column, Row, Text, Image, Spacer,
 * LinearProgressIndicator; background, cornerRadius, padding, paddingAll, size, width, height,
 * fillMax*, plus openURL for taps), keep their exact import names, and declare everything inside the function.
 */
import { Box, Column, Image, LinearProgressIndicator, Row, Spacer, Text } from "@expo/ui/jetpack-compose";
import {
  background,
  cornerRadius,
  fillMaxSize,
  fillMaxWidth,
  height,
  openURL,
  padding,
  paddingAll,
  size,
  width,
} from "@expo/ui/jetpack-compose/modifiers";
import { createWidget, widgetsDirectory } from "expo-widgets";

import { EMPTY_WIDGET_PROPS, type LambaWidgetProps, type LambaWidgets } from "./types";

// Figma 9.2: today's plan; streak at risk in the evening; full day.
const LambaToday = (p: LambaWidgetProps) => {
  "widget";
  const C = {
    card: "#FFFFFF",
    ink: "#1D1D1B",
    sub: "#5F5E57",
    prayerTint: "#FCE7C4",
    orangeText: "#96500D",
    green: "#357A48",
    onDark: "#FFFFFF",
    night: "#233047",
    nightText: "#DCE6F7",
    muted: "#EDEADB",
    prayer: "#F0A030",
    warn: "#A4570E",
  };
  const dark = p.mood === "fullDay" || p.mood === "night";
  const bg =
    p.mood === "fullDay" ? C.green : p.mood === "night" ? C.night : p.mood === "atRisk" ? C.prayerTint : C.card;
  const ink = dark ? C.onDark : C.ink;
  const sub = p.mood === "night" ? C.nightText : dark ? C.onDark : p.mood === "atRisk" ? C.orangeText : C.sub;
  const lamb = p.lamb ? (
    <Image source={{ uri: p.lamb }} contentScale="fit" modifiers={[size(104, 114)]} />
  ) : (
    <Spacer modifiers={[size(104, 114)]} />
  );

  if (p.mood === "atRisk" || dark) {
    return (
      <Row
        verticalAlignment="center"
        horizontalArrangement={{ spacedBy: 12 }}
        modifiers={[fillMaxSize(), background(bg), cornerRadius(24), paddingAll(12), openURL("lambapp:///")]}
      >
        {lamb}
        <Column verticalArrangement={{ spacedBy: 4 }}>
          <Text color={p.mood === "atRisk" ? C.orangeText : ink} style={{ fontSize: 14, fontWeight: "bold" }}>
            {p.mood === "atRisk" ? `${p.streak} days at risk` : `${p.streak}-day streak`}
          </Text>
          <Text color={ink} maxLines={1} style={{ fontSize: 20, fontWeight: "800" }}>
            {p.title}
          </Text>
          <Text color={sub} maxLines={2} style={{ fontSize: 12 }}>
            {p.message}
          </Text>
        </Column>
      </Row>
    );
  }

  return (
    <Row
      verticalAlignment="center"
      horizontalArrangement={{ spacedBy: 10 }}
      modifiers={[fillMaxSize(), background(C.card), cornerRadius(24), paddingAll(10), openURL("lambapp:///")]}
    >
      <Box contentAlignment="center" modifiers={[size(116, 132), background(C.prayerTint), cornerRadius(18)]}>
        {lamb}
      </Box>
      <Column verticalArrangement={{ spacedBy: 6 }} modifiers={[fillMaxWidth()]}>
        <Row verticalAlignment="center" modifiers={[fillMaxWidth()]}>
          <Text color={C.ink} style={{ fontSize: 17, fontWeight: "800" }}>
            Today
          </Text>
          <Spacer modifiers={[width(8)]} />
          <Text color={C.warn} style={{ fontSize: 13, fontWeight: "bold" }}>
            {`${p.streak}-day streak`}
          </Text>
        </Row>
        {p.tasks.map((t) => (
          <Row key={t.id} verticalAlignment="center">
            <Text color={t.done ? C.green : t.next ? C.warn : C.sub} style={{ fontSize: 13, fontWeight: "bold" }}>
              {t.done ? "✓" : "•"}
            </Text>
            <Spacer modifiers={[width(8)]} />
            <Text
              color={t.done || t.optional ? C.sub : C.ink}
              maxLines={1}
              style={{
                fontSize: 13,
                fontWeight: t.next ? "600" : "normal",
                textDecoration: t.done ? "lineThrough" : "none",
              }}
            >
              {t.next ? `${t.short} · Next` : t.short}
            </Text>
          </Row>
        ))}
        <LinearProgressIndicator
          progress={p.planCount > 0 ? p.doneCount / p.planCount : 0}
          color={C.prayer}
          trackColor={C.muted}
          modifiers={[fillMaxWidth(), height(6)]}
        />
      </Column>
    </Row>
  );
};

// Figma 9.5: the small "VERSE" card.
const LambaVerse = (p: LambaWidgetProps) => {
  "widget";
  const C = { card: "#FFFFFF", ink: "#1D1D1B", sub: "#5F5E57", green: "#357A48" };
  return (
    <Column
      verticalArrangement={{ spacedBy: 4 }}
      modifiers={[
        fillMaxSize(),
        background(C.card),
        cornerRadius(24),
        padding(14, 12, 10, 8),
        openURL("lambapp:///verse-of-the-day"),
      ]}
    >
      <Text color={C.green} style={{ fontSize: 11, fontWeight: "600", letterSpacing: 0.5 }}>
        VERSE
      </Text>
      <Text color={C.ink} maxLines={4} style={{ fontSize: 14, fontFamily: "serif" }}>
        {`“${p.verseText}”`}
      </Text>
      <Row verticalAlignment="bottom" modifiers={[fillMaxWidth()]}>
        <Text color={C.sub} style={{ fontSize: 10 }}>
          {p.verseRef}
        </Text>
        <Spacer modifiers={[width(4)]} />
        {p.verseLamb ? (
          <Image source={{ uri: p.verseLamb }} contentScale="fit" modifiers={[size(54, 59)]} />
        ) : null}
      </Row>
    </Column>
  );
};

// Only ever loaded through getWidgets() in src/lib/widgets.ts, never imported directly.
export const widgets: LambaWidgets = {
  directory: widgetsDirectory,
  LambaToday: createWidget("LambaToday", LambaToday, EMPTY_WIDGET_PROPS),
  LambaVerse: createWidget("LambaVerse", LambaVerse, EMPTY_WIDGET_PROPS),
};
