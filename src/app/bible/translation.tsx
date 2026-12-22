import { CheckCircleIcon } from "@solar-icons/react-native/bold/check-circle";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { SheetView } from "@/components/circles/SheetView";
import { useTranslations } from "@/hooks/bible/useBibleText";
import { useThemeColor } from "@/hooks/useThemeColor";
import { type BibleVersion, useBibleVersion } from "@/stores/bible-version";

// bible translation picker
export default function TranslationSheet() {
  const version = useBibleVersion((s) => s.version);
  const setVersion = useBibleVersion((s) => s.setVersion);
  const { translations, isLoading, failed } = useTranslations();

  // pick a translation and close
  const pick = (v: BibleVersion | null) => {
    setVersion(v);
    router.back();
  };

  return (
    <SheetView>
      <Text accessibilityRole="header" className="font-display-bold text-heading-m text-text-primary">
        Bible translation
      </Text>
      <Text className="font-sans text-body-m text-text-secondary">
        KJV is built in and works offline. Other translations come from YouVersion and need a connection.
      </Text>

      <View accessibilityRole="radiogroup" className="rounded-md bg-bg-muted px-md py-0.5">
        <Option
          abbreviation="KJV"
          name="King James Version · works offline"
          selected={version === null}
          divider={translations.length > 0}
          onPress={() => pick(null)}
        />
        {translations.map((t, i) => (
          <Option
            key={t.id}
            abbreviation={t.abbreviation}
            name={t.name}
            selected={version?.id === t.id}
            divider={i < translations.length - 1}
            onPress={() => pick({ id: t.id, abbreviation: t.abbreviation, name: t.name })}
          />
        ))}
      </View>

      {isLoading ? (
        <Text className="font-sans text-caption text-text-secondary">Loading translations…</Text>
      ) : null}
      {failed ? (
        <Text className="font-sans text-caption text-text-secondary">
          Other translations can&apos;t be loaded right now. You can keep reading the KJV.
        </Text>
      ) : null}

      <Button label="Close" variant="secondary" onPress={() => router.back()} />
    </SheetView>
  );
}

// one translation to pick
function Option({
  abbreviation,
  name,
  selected,
  divider,
  onPress,
}: {
  abbreviation: string;
  name: string;
  selected: boolean;
  divider: boolean;
  onPress: () => void;
}) {
  const green = useThemeColor("brand-green");

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      className={`min-h-[52px] flex-row items-center gap-3 py-2 active:opacity-70 ${
        divider ? "border-b border-border-default" : ""
      }`}
    >
      <View className="flex-1 gap-px">
        <Text className="font-sans-semibold text-[15px] text-text-primary">{abbreviation}</Text>
        <Text className="font-sans text-caption text-text-secondary">{name}</Text>
      </View>
      {selected ? <CheckCircleIcon size={22} color={green} /> : null}
    </Pressable>
  );
}
