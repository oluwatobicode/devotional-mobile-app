import type { ImageSource } from "expo-image";

import type { WardrobeItemId } from "@/stores/wardrobe";

export type WardrobeSlot = "head" | "face" | "neck";

type Box = { x: number; y: number; width: number; height: number };

export type WardrobeItem = {
  id: WardrobeItemId;
  name: string;
  slot: WardrobeSlot;
  thumb: { source: ImageSource; width: number; height: number };
  onLamb: { source: ImageSource } & Box;
  unlock?: { badge: string; label: string };
};

const crown = require("@/assets/lamb/wardrobe/crown.svg");
const glasses = require("@/assets/lamb/wardrobe/round-glasses.svg");
const partyHat = require("@/assets/lamb/wardrobe/party-hat.svg");
const scarf = require("@/assets/lamb/wardrobe/scarf.svg");
const bowTie = require("@/assets/lamb/wardrobe/bow-tie.svg");
const beanie = require("@/assets/lamb/wardrobe/wool-beanie.svg");

export const WARDROBE: WardrobeItem[] = [
  {
    id: "crown",
    name: "Crown",
    slot: "head",
    thumb: { source: crown, width: 44, height: 26.714 },
    onLamb: { source: require("@/assets/lamb/wardrobe/crown-on.svg"), x: 67, y: -6, width: 56, height: 34 },
  },
  {
    id: "round-glasses",
    name: "Round glasses",
    slot: "face",
    thumb: { source: glasses, width: 44, height: 17.6 },
    onLamb: { source: require("@/assets/lamb/wardrobe/round-glasses-on.svg"), x: 62, y: 74, width: 60, height: 24 },
  },
  {
    id: "party-hat",
    name: "Party hat",
    slot: "head",
    thumb: { source: partyHat, width: 40, height: 40 },
    onLamb: { source: partyHat, x: 70, y: -26, width: 50, height: 50 },
  },
  {
    id: "scarf",
    name: "Scarf",
    slot: "neck",
    thumb: { source: scarf, width: 40, height: 40 },
    onLamb: { source: scarf, x: 65, y: 108, width: 60, height: 60 },
  },
  {
    id: "bow-tie",
    name: "Bow tie",
    slot: "neck",
    thumb: { source: bowTie, width: 40, height: 40 },
    onLamb: { source: bowTie, x: 73, y: 110, width: 44, height: 44 },
    unlock: { badge: "streak-30", label: "30-day streak" },
  },
  {
    id: "wool-beanie",
    name: "Wool beanie",
    slot: "head",
    thumb: { source: beanie, width: 40, height: 40 },
    onLamb: { source: beanie, x: 63, y: -22, width: 64, height: 64 },
    unlock: { badge: "circle-builder", label: "Circle builder" },
  },
];

// finds a wardrobe item by id
export const wardrobeItem = (id: WardrobeItemId) => WARDROBE.find((item) => item.id === id);

// puts on or takes off a wardrobe item
export function toggleItem(wearing: WardrobeItemId[], id: WardrobeItemId): WardrobeItemId[] {
  if (wearing.includes(id)) return wearing.filter((w) => w !== id);
  const slot = wardrobeItem(id)?.slot;
  return [...wearing.filter((w) => wardrobeItem(w)?.slot !== slot), id];
}
