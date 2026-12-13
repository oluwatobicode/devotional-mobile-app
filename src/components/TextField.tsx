import { EyeClosedIcon } from "@solar-icons/react-native/linear/eye-closed";
import { EyeIcon } from "@solar-icons/react-native/linear/eye";
import { useState } from "react";
import { Pressable, Text, TextInput, View, type TextInputProps } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";

type TextFieldProps = Omit<TextInputProps, "style" | "className"> & {
  label: string;
  /** Grey hint under the field, e.g. "At least 8 characters". */
  helper?: string;
  /** Red message under the field. Wins over `helper`. */
  error?: string;
};

/**
 * Labelled input from Figma ("Text field": Default, Focused, Error).
 * Any normal TextInput prop (keyboardType, autoComplete, …) passes straight through.
 */
export function TextField({
  label,
  helper,
  error,
  secureTextEntry,
  onFocus,
  onBlur,
  ...inputProps
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);

  const ink = useThemeColor("text-primary");
  const placeholder = useThemeColor("text-secondary");
  const green = useThemeColor("brand-green");

  const border = error
    ? "border-2 border-accent-rose"
    : focused
      ? "border-2 border-brand-green"
      : "border-[1.5px] border-border-default";

  const message = error ?? helper;

  return (
    <View className="gap-xs">
      <Text className="font-sans-semibold text-[13px] leading-[17px] text-text-secondary">
        {label}
      </Text>

      <View className={`flex-row items-center gap-sm rounded-md bg-bg-card pl-lg pr-md ${border}`}>
        <TextInput
          {...inputProps}
          accessibilityLabel={label}
          secureTextEntry={secureTextEntry && hidden}
          placeholderTextColor={placeholder}
          selectionColor={green}
          cursorColor={green}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e); // react-hook-form needs this to know the field was touched
          }}
          // A multi-line field grows with its text and keeps space above the first line;
          // without padding, iOS puts the first line right against the top border.
          textAlignVertical={inputProps.multiline ? "top" : "center"}
          className={`flex-1 font-sans text-[16px] text-text-primary ${
            inputProps.multiline ? "min-h-[96px] pb-[14px] pt-[14px] leading-[22px]" : "h-[52px]"
          }`}
        />

        {secureTextEntry ? (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={hidden ? "Show password" : "Hide password"}
          >
            {hidden ? <EyeIcon size={22} color={ink} /> : <EyeClosedIcon size={22} color={ink} />}
          </Pressable>
        ) : null}
      </View>

      {message ? (
        <Text
          className={`font-sans text-caption ${error ? "text-accent-rose" : "text-text-secondary"}`}
        >
          {message}
        </Text>
      ) : null}
    </View>
  );
}
