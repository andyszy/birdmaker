/** The catalog: what each bird is, what lists call it, and how it looks. One small file for each, in `birds/`, so anyone can add one. */
import { LIST } from "./catalog.js";
import type { Way } from "./ways.js";

/** The parts of a bird that can have a color, and what each means. Those left out take the color of the part beside them. */
export const PARTS = {
  body: "Body, and all without a color", beak: "Beak", legs: "Legs and feet",
  head: "Head", crown: "Top of the head", nape: "Back of the neck", throat: "Throat", cheek: "Cheek", brow: "Stripe over the eye", mask: "Stripe through the eye", collar: "Ring around the neck", face: "An owl's face", crest: "Crest", bill: "Tip of the beak", iris: "Eye", ring: "Ring around the eye",
  breast: "Breast", belly: "Belly", flank: "Sides", vent: "Under the tail", back: "Back", rump: "Over the tail",
  wing: "Wings", coverts: "Front of the wing", flight: "Back of the wing", patch: "Patch on the open wing", bar: "Bars across the wing", tips: "Outer part of the wing", tipSpot: "Spots at the wing tips",
  tail: "Tail", tailTip: "Tip of the tail", tailEdge: "Sides of the tail",
} as const;
export type Part = keyof typeof PARTS;

/** What sets a bird's shape beside its measurements: least, most, what it is when left out, and what it does. */
export const SHAPES = {
  lean: [0, 70, 0, "How upright it stands, in degrees"],
  head: [0.4, 2, 1, "Size of the head"], wide: [0.6, 1.5, 0.94, "Width of the body"], long: [0.6, 1.6, 1.1, "Length of the body"], deep: [0.6, 1.5, 0.92, "Depth of the body"],
  neck: [0, 16, 0, "Length of the neck beyond a songbird's, in body sizes"], slender: [0, 0.95, 0.5, "How thin a long neck is"],
  tibia: [0, 8, 0, "Length of the thighs beyond a songbird's, in body sizes"], foot: [0.3, 2, 1, "Size of the feet"],
  bill: [0.2, 2, 1, "Length of the beak beside what it measures"], thick: [0.3, 2, 1, "Thickness of the beak"], hook: [-1, 2, 0, "How far the beak bends down"],
  tail: [0.1, 2, 1, "Length of the tail beside what it measures"], fork: [-3, 3, 0, "Above 0 a forked tail, below 0 a pointed one"], fan: [0.2, 2, 1, "Width of the tail"], arch: [0, 3, 0, "How high the tail stands"], droop: [0, 8, 0, "How far a high tail bends back down"],
  arm: [0.5, 2, 1, "Length of the inner wing"], chord: [0.4, 2, 1, "Width of the wing"], folds: [0.2, 1.5, 1, "Length of the folded wing"], tipsFrom: [0.3, 1, 0.62, "Where on the wing its tips begin"],
  crest: [0, 3, 0, "Height of the crest"], ears: [0, 2, 0, "Height of an owl's ear tufts"], comb: [0, 2, 0, "Size of a rooster's comb"], eye: [0.5, 2, 1, "Size of the eyes"], broad: [0.6, 1.8, 1, "Width of the head"], flat: [0.3, 1.4, 1, "How far the face comes forward"],
  grain: [0, 1, 0, "How clearly each feather shows"], spots: [0, 1, 0, "Pale spots"], scale: [0.1, 3, 1, "Size of the whole bird beside what it measures"],
} as const satisfies Record<string, readonly [number, number, number, string]>;
/** Shapes that a bird has or doesn't have. */
export const TRAITS = { owl: "The round face of an owl", tucks: "Holds a long neck in an S", spoon: "A beak that widens toward its tip, like a duck's" } as const;
export type Shape = { [K in keyof typeof SHAPES]?: number } & { [K in keyof typeof TRAITS]?: boolean };

/** A bird's measurements as AVONET takes them, in millimeters and grams. */
export const SIZES = {
  beak: "Beak from the skull to its tip", beakWidth: "Width of the beak", beakDepth: "Depth of the beak", leg: "Lower leg", wing: "Folded wing from the wrist to its tip",
  tip: "How far the wing's tip reaches past its first secondary feather", inner: "Folded wing from the wrist to the first secondary feather", tail: "Tail", weight: "Weight in grams",
} as const;
export type Size = Record<keyof typeof SIZES, number>;
export type Paint = Partial<Record<Part, string>> & { body: string; beak: string; legs: string };

/** One file in `birds/`: an order, a family, a species or a form of a species, such as the female. */
export type Bird = {
  id: string; name: string; scientific?: string; alsoCalled?: string[];
  /** The group it belongs to: a species' family, or a family's order. */ parent?: string;
  /** For a female, a young bird or another color of a species: which one. */ formOf?: string;
  /** How common this form is beside the others. */ share?: number;
  /** For a group: the bird that stands in for those the catalog lacks. */ typical?: string;
  way?: Way; shape?: Shape; paint?: Paint; size?: Size;
  /** Where the measurements come from: AVONET, or a page. */ sizeFrom?: string;
};
export type Look = Shape & { way: Way; paint: Paint; size: Size };
/** A bird with the look it is drawn with. `like` names the relative it borrows from when the catalog lacks it. */
export type Found = Bird & { look: Look; like?: string };

/** A name as lists write it, without marks, ranks and authors: "Turdus merula Linnaeus, 1758" is "turdus merula". */
export const plain = (name: string) => name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\([^)]*\)/g, " ").replace(/[’'`]/g, "").replace(/[^\p{L}\d]+/gu, " ").replace(/\b(ssp|subsp|var|cf|aff|sp|spp)\b/g, " ").replace(/\s+/g, " ").trim();

/** A catalog from a list of entries. The library's own is made from `birds/`, and a page can make another with a bird that someone is still drawing. */
export function catalogOf(list: readonly Bird[]) {
  const byId = new Map(list.map((b) => [b.id, b])), up = (b: Bird) => byId.get(b.formOf ?? b.parent ?? "");
  /** What an entry says itself, or else its typical bird, or else its parent. Each field is taken whole, and no entry is asked twice. */
  function from<K extends "way" | "shape" | "paint" | "size">(b: Bird | undefined, field: K, seen = new Set<Bird>()): Bird[K] {
    if (!b || seen.has(b)) return undefined;
    seen.add(b);
    return b[field] ?? from(byId.get(b.typical ?? ""), field, seen) ?? from(up(b), field, seen);
  }
  function lookOf(b: Bird): Look | null {
    const way = from(b, "way"), paint = from(b, "paint"), size = from(b, "size");
    return way && paint && size ? { ...from(b, "shape"), way, paint, size } : null;
  }
  const names = new Map<string, Bird>(), genera = new Map<string, Bird>();
  for (const b of list) if (!b.formOf) for (const n of [b.scientific, b.name, ...(b.alsoCalled ?? [])]) if (n && !names.has(plain(n))) names.set(plain(n), b);
  // A genus is drawn as its family's typical bird, if that is one of them.
  const typical = new Set(list.map((b) => b.typical)), first = [...list].sort((a, b) => Number(typical.has(b.id)) - Number(typical.has(a.id)));
  for (const b of first) if (b.size && b.scientific) for (const n of [b.scientific, ...(b.alsoCalled ?? [])]) { const genus = plain(n).split(" ")[0]; if (!genera.has(genus)) genera.set(genus, b); }
  const found = (b: Bird | undefined, like?: string): Found | null => { const look = b && lookOf(b); return look ? { ...b, look, ...(like && { like }) } : null; };
  /** A bird by its id. Null for an order, which has no look. */
  const birdBy = (id: string) => found(byId.get(id));
  /** The most exact bird for a common or scientific name. "Turdus merula mauritanicus" is the blackbird, and "Turdus pilaris" borrows the look of another thrush. Null when the catalog has no relative. */
  function birdOf(name: string): Found | null {
    const words = plain(name).split(" "), exact = names.get(words.join(" "));
    if (exact) return exact.typical && !exact.size ? found(exact, exact.typical) : found(exact);
    const species = words.length > 2 ? names.get(words.slice(0, 2).join(" ")) : undefined;
    if (species) return found(species);
    const kin = words.length > 1 ? genera.get(words[0]) : genera.get(words[0]) ?? undefined;
    return kin ? { ...found(kin, kin.id)!, name, scientific: undefined, alsoCalled: undefined } : null;
  }
  /** The forms of a species with how common each is, the species itself first. A chicken is only its forms. */
  function formsOf(id: string): Bird[] {
    const b = byId.get(id), forms = list.filter((f) => f.formOf === id);
    return b ? (b.paint ? [b, ...forms] : forms.length ? forms : [b]) : [];
  }
  /** The family and the order of a bird, the nearest first. */
  function groupsOf(id: string): Bird[] {
    const out: Bird[] = [];
    for (let b = byId.get(id); (b = b && up(b)) && !out.includes(b); ) if (!b.size) out.push(b);
    return out;
  }
  return { list, byId, birdBy, birdOf, formsOf, groupsOf, lookOf };
}

export const CATALOG = catalogOf(LIST);
export const { birdBy, birdOf, formsOf, groupsOf } = CATALOG;
/** Every species, without groups and forms. */
export const SPECIES = LIST.filter((b) => b.size && !b.formOf);
