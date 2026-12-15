import { Image, type ImageSource } from "expo-image";

export type LambPose =
  | "hello"
  | "happy"
  | "sleepy"
  | "waiting"
  | "bookworm"
  | "at-the-cross"
  | "too-cool"
  | "oops"
  | "praying"
  | "party";

interface PoseConfig {
  source: ImageSource;
  ratio: number;
}

const POSES: Record<LambPose, PoseConfig> = {
  hello: {
    source: require("@/assets/lamb/hello.svg"),
    ratio: 244 / 267,
  },
  happy: {
    source: require("@/assets/lamb/happy.svg"),
    ratio: 244 / 267,
  },
  sleepy: {
    source: require("@/assets/lamb/sleepy.svg"),
    ratio: 244 / 267,
  },
  waiting: {
    source: require("@/assets/lamb/waiting.svg"),
    ratio: 244 / 267,
  },
  bookworm: {
    source: require("@/assets/lamb/bookworm.svg"),
    ratio: 245 / 283,
  },
  "at-the-cross": {
    source: require("@/assets/lamb/at-the-cross.svg"),
    ratio: 357 / 291,
  },
  "too-cool": {
    source: require("@/assets/lamb/too-cool.svg"),
    ratio: 245 / 267,
  },
  oops: {
    source: require("@/assets/lamb/oops.svg"),
    ratio: 297 / 279,
  },
  praying: {
    source: require("@/assets/lamb/praying.svg"),
    ratio: 245 / 267,
  },
  party: {
    source: require("@/assets/lamb/party.svg"),
    ratio: 276.4 / 338.8,
  },
};

export interface LambProps {
  pose: LambPose;
  height: number;
  decorative?: boolean;
}

// lamb illustration in the given pose
export function Lamb({ pose, height, decorative = false }: LambProps) {
  const { source, ratio } = POSES[pose];

  return (
    <Image
      source={source}
      style={{ height, width: height * ratio }}
      contentFit="contain"
      accessible={!decorative}
      accessibilityLabel={decorative ? undefined : "Lamb"}
    />
  );
}
