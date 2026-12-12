import { Text } from "react-native";

type HeadlineProps = {
  /** The dark part, e.g. "Save your". */
  children: string;
  /** The green part, e.g. "streak". */
  highlight: string;
  /** Dark text after the green part, e.g. "?". */
  after?: string;
  className?: string;
};

/**
 * Big title with one green word (Figma "Display/L").
 * A <Text> inside a <Text> inherits the outer styles, so only the colour changes.
 */
export function Headline({ children, highlight, after, className }: HeadlineProps) {
  return (
    <Text
      accessibilityRole="header"
      className={`font-display text-display-l text-text-primary ${className ?? ""}`}
    >
      {children} <Text className="text-brand-green">{highlight}</Text>
      {after}
    </Text>
  );
}
