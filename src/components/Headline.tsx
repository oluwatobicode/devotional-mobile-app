import { Text } from "react-native";

type HeadlineProps = {
  children: string;
  highlight: string;
  after?: string;
  className?: string;
};

// big title with one green word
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
