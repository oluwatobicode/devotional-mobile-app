import { ChatRoundLineIcon } from "@solar-icons/react-native/linear/chat-round-line";
import { CrownIcon } from "@solar-icons/react-native/linear/crown";
import { CrownStarIcon } from "@solar-icons/react-native/linear/crown-star";
import { DocumentTextIcon } from "@solar-icons/react-native/linear/document-text";
import { FireIcon } from "@solar-icons/react-native/linear/fire";
import { HeartIcon } from "@solar-icons/react-native/linear/heart";
import { JusticeScaleIcon } from "@solar-icons/react-native/linear/justice-scale";
import { LetterIcon } from "@solar-icons/react-native/linear/letter";
import { MegaphoneIcon } from "@solar-icons/react-native/linear/megaphone";
import { MusicNoteIcon } from "@solar-icons/react-native/linear/music-note";

import type { SectionId } from "@/data/bible-sections";

const ICONS: Record<SectionId, React.ComponentType<{ size?: number; color?: string }>> = {
  law: JusticeScaleIcon,
  history: CrownIcon,
  poetry: MusicNoteIcon,
  "major-prophets": MegaphoneIcon,
  "minor-prophets": ChatRoundLineIcon,
  gospels: HeartIcon,
  acts: FireIcon,
  "pauls-letters": LetterIcon,
  "other-letters": DocumentTextIcon,
  revelation: CrownStarIcon,
};

// icon for a bible section
export function SectionIcon({ id, size, color }: { id: SectionId; size: number; color: string }) {
  const Icon = ICONS[id];
  return <Icon size={size} color={color} />;
}
