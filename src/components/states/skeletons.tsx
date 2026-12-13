import { View } from "react-native";

import { Skeleton, SkeletonCard, SkeletonScreen } from "./Skeleton";

// Loading layouts for the main screens (Figma 11.3–11.7). Each one copies the shape of the
// real screen so nothing jumps when the content arrives. Show them while data is loading:
//   if (!ready) return <TodaySkeleton />;

/** A row of `count` copies of the same shape. */
function Repeat({ count, children }: { count: number; children: React.ReactNode }) {
  return Array.from({ length: count }, (_, i) => <View key={i}>{children}</View>);
}

/** Icon square + two lines, inside a soft card (task cards, circle cards, library cards). */
function RowCard({
  height,
  icon = 42,
  round = false,
  lines,
}: {
  height: number;
  icon?: number;
  round?: boolean;
  lines: { width: number; height: number }[];
}) {
  return (
    <SkeletonCard className="flex-row items-center gap-3 rounded-md px-[14px]">
      <View style={{ height }} className="justify-center">
        <Skeleton width={icon} height={icon} radius={round ? icon / 2 : 12} />
      </View>
      <View className="flex-1 gap-2">
        {lines.map((line, i) => (
          <Skeleton key={i} width={line.width} height={line.height} radius={Math.min(line.height / 2, 6)} />
        ))}
      </View>
    </SkeletonCard>
  );
}

// Figma 11.3 · Loading · Today
export function TodaySkeleton() {
  return (
    <SkeletonScreen caption="Getting your day ready…" gap={18}>
      <View className="flex-row items-center justify-between">
        <Skeleton width={160} height={32} radius={10} />
        <Skeleton width={100} height={34} />
      </View>

      <View className="flex-row justify-between">
        <Repeat count={7}>
          <Skeleton width={44} height={48} radius={22} />
        </Repeat>
      </View>

      {/* Lamb + verse bubble */}
      <View className="flex-row items-start gap-4">
        <Skeleton width={120} height={130} radius={60} tone="soft" />
        <View className="flex-1 gap-2 pt-1">
          <Skeleton height={70} radius={18} />
          <Skeleton width={150} height={14} />
        </View>
      </View>

      <View className="gap-[10px]">
        <RowCard height={70} lines={[{ width: 150, height: 14 }, { width: 90, height: 10 }]} />
        <RowCard height={72} lines={[{ width: 130, height: 14 }, { width: 70, height: 10 }]} />
        <RowCard height={70} lines={[{ width: 160, height: 14 }, { width: 110, height: 10 }]} />
        <RowCard height={68} round lines={[{ width: 190, height: 14 }, { width: 140, height: 10 }]} />
      </View>
    </SkeletonScreen>
  );
}

// Figma 11.4 · Loading · Library
export function LibrarySkeleton() {
  return (
    <SkeletonScreen caption="Opening your library...">
      <View className="flex-row items-center justify-between">
        <Skeleton width={150} height={34} radius={10} tone="soft" />
        <Skeleton width={44} height={44} tone="soft" />
      </View>
      <Skeleton height={44} tone="soft" />

      {/* Continue reading */}
      <SkeletonCard className="gap-[10px] rounded-lg p-lg">
        <Skeleton width={100} height={10} radius={6} />
        <Skeleton width={120} height={22} radius={6} />
        <Skeleton width={170} height={6} />
        <Skeleton width={80} height={32} />
      </SkeletonCard>

      <RowCard
        height={96}
        lines={[{ width: 140, height: 16 }, { width: 180, height: 10 }, { width: 240, height: 6 }]}
      />
      <RowCard
        height={96}
        lines={[{ width: 140, height: 16 }, { width: 180, height: 10 }, { width: 240, height: 6 }]}
      />

      <View className="flex-row gap-2">
        {[0, 1, 2].map((i) => (
          <SkeletonCard key={i} className="flex-1 gap-xs rounded-[14px] p-3">
            <Skeleton width={70} height={12} radius={6} />
            <Skeleton width={50} height={10} radius={6} />
          </SkeletonCard>
        ))}
      </View>
    </SkeletonScreen>
  );
}

// Figma 11.5 · Loading · Circles home
export function CirclesSkeleton() {
  const lines = [
    { width: 150, height: 16 },
    { width: 190, height: 10 },
    { width: 120, height: 10 },
  ];

  return (
    <SkeletonScreen caption="Gathering your circles...">
      <Skeleton width={140} height={34} radius={10} tone="soft" />
      <Skeleton height={12} tone="soft" />
      <Skeleton width={90} height={10} tone="soft" />
      {/* Seed circles: a family card, then a partner card. */}
      <RowCard height={112} icon={44} lines={lines} />
      <RowCard height={78} icon={44} lines={lines} />
      <View className="flex-row gap-sm">
        <Skeleton grow height={58} tone="soft" />
        <Skeleton grow height={58} tone="soft" />
      </View>
    </SkeletonScreen>
  );
}

// Figma 11.6 · Loading · Circle detail (a pushed screen, so no tab bar)
export function CircleDetailSkeleton() {
  return (
    <SkeletonScreen caption="Checking the board..." tab={false} gap={14}>
      <View className="flex-row items-center justify-between">
        <Skeleton width={24} height={24} radius={6} tone="soft" />
        <Skeleton width={110} height={12} tone="soft" />
        <Skeleton width={24} height={24} radius={6} tone="soft" />
      </View>

      {/* Challenge header */}
      <SkeletonCard className="flex-row items-center justify-between rounded-lg p-lg">
        <View className="gap-[10px]">
          <Skeleton width={120} height={10} />
          <Skeleton width={140} height={24} radius={6} />
          <Skeleton width={150} height={22} />
          <Skeleton width={190} height={6} />
        </View>
        <Skeleton width={90} height={96} radius={45} />
      </SkeletonCard>

      <View className="flex-row justify-between">
        <Skeleton width={110} height={10} tone="soft" />
        <Skeleton width={70} height={10} tone="soft" />
      </View>

      {/* Today's board: 5 people */}
      <SkeletonCard className="rounded-md px-md py-xs">
        {[0, 1, 2, 3, 4].map((i) => (
          <View key={i} className="flex-row items-center justify-between py-3">
            <View className="flex-row items-center gap-sm">
              <Skeleton width={34} height={34} />
              <View className="gap-xs">
                <Skeleton width={110} height={12} />
                <Skeleton width={80} height={10} />
              </View>
            </View>
            <Skeleton width={56} height={14} />
          </View>
        ))}
      </SkeletonCard>
    </SkeletonScreen>
  );
}

// Figma 11.7 · Loading · You
export function YouSkeleton() {
  return (
    <SkeletonScreen caption="Loading your walk...">
      <View className="flex-row items-center justify-between">
        <Skeleton width={80} height={34} radius={10} tone="soft" />
        <Skeleton width={44} height={44} tone="soft" />
      </View>

      {/* Profile */}
      <View className="flex-row items-center gap-md">
        <Skeleton width={68} height={68} tone="soft" />
        <View className="gap-2">
          <Skeleton width={150} height={20} radius={6} tone="soft" />
          <Skeleton width={170} height={10} tone="soft" />
          <Skeleton width={100} height={20} tone="soft" />
        </View>
      </View>

      {/* Month calendar: 5 weeks of 7 days */}
      <SkeletonCard className="gap-2 rounded-md p-md">
        <View className="items-center">
          <Skeleton width={120} height={14} radius={6} />
        </View>
        {[0, 1, 2, 3, 4].map((week) => (
          <View key={week} className="flex-row justify-between">
            <Repeat count={7}>
              <Skeleton width={36} height={30} />
            </Repeat>
          </View>
        ))}
      </SkeletonCard>

      {/* Stats */}
      <View className="flex-row gap-sm">
        {[0, 1, 2].map((i) => (
          <SkeletonCard key={i} className="flex-1 items-center gap-xs rounded-md p-md">
            <Skeleton width={40} height={20} radius={6} />
            <Skeleton width={70} height={10} />
          </SkeletonCard>
        ))}
      </View>

      {/* Badges */}
      <View className="flex-row gap-sm">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} grow height={50} radius={16} tone="soft" />
        ))}
      </View>
    </SkeletonScreen>
  );
}
