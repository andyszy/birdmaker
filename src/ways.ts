/*! From OpenCities (engine/explore/bird-ways.ts), MIT, (c) 2026 William Zhu and OpenCities contributors. */

/** How each kind of bird lives. Distances and speeds are typical ones for birds that know people. */
export type Habit = {
  about: string;
  /** The fewest and the most birds that keep together. */ many: [number, number];
  /** How near someone may come, in meters, and how fast they fly, in meters per second. */ shy: number; fast: number;
  /** How they like each kind of spot. */ seats: Partial<Record<Seat, number>>;
  /** How they get about on the ground, how fast, and how far. */ step: "walk" | "hop" | "dash" | "still"; pace: number; roam: number;
  /** The share of their flight that is gliding, and how often the flock circles before it lands. */ glide: number; wheel: number;
  /** Runs from people first. */ runs?: boolean;
  /** Out by night, or by day and night. Most birds sleep in the dark. */ out?: "night" | "both";
  /** Hardly ever comes down where people see it. */ sky?: boolean;
};
export type Seat = "ground" | "lawn" | "roof" | "tree" | "lamp" | "water" | "shore";
export const WAYS = {
  flock: { about: "In flocks on pavement and roofs, like pigeons, sparrows and starlings", many: [4, 12], shy: 1.9, fast: 11, seats: {ground: 5, lawn: 2, roof: 3, lamp: 0.4, tree: 0.6}, step: "walk", pace: 0.45, roam: 2.2, glide: 0.12, wheel: 0.5 },
  pair: { about: "Alone or in pairs, like many doves", many: [1, 3], shy: 2.6, fast: 12, seats: {ground: 3, lawn: 3, roof: 2, lamp: 1, tree: 1}, step: "walk", pace: 0.35, roam: 2, glide: 0.08, wheel: 0 },
  chicken: { about: "Scratching on the ground, and running before they fly", many: [3, 8], shy: 2.1, fast: 6, seats: {lawn: 6, ground: 4}, step: "walk", pace: 0.4, roam: 4, glide: 0, wheel: 0, runs: true },
  crow: { about: "Walking on lawns and sitting on roofs, like crows and magpies", many: [1, 3], shy: 4.5, fast: 9, seats: {lawn: 3, ground: 1.5, roof: 2.5, lamp: 1.5, tree: 2}, step: "walk", pace: 0.45, roam: 4, glide: 0.2, wheel: 0.1 },
  song: { about: "Singing in trees and hopping below them", many: [1, 2], shy: 3.2, fast: 8, seats: {tree: 5, lawn: 2.5, ground: 1, roof: 0.7, lamp: 0.5}, step: "hop", pace: 0.8, roam: 2, glide: 0.25, wheel: 0 },
  lawn: { about: "Running over lawns, like robins and blackbirds", many: [1, 2], shy: 3.6, fast: 10, seats: {lawn: 9, shore: 1.5, ground: 0.5}, step: "dash", pace: 1.5, roam: 6, glide: 0.1, wheel: 0 },
  parrot: { about: "In loud flocks from tree to tree", many: [3, 9], shy: 4, fast: 13, seats: {tree: 7, lawn: 2}, step: "walk", pace: 0.25, roam: 2, glide: 0.1, wheel: 0.6 },
  tern: { about: "Hovering around trees, like the white tern", many: [1, 2], shy: 3, fast: 8, seats: {tree: 8}, step: "still", pace: 0, roam: 0, glide: 0.1, wheel: 0.7 },
  gull: { about: "Gliding between roofs, lamps and water", many: [1, 5], shy: 3.4, fast: 9, seats: {ground: 1.5, roof: 3, lamp: 2, water: 2, shore: 3}, step: "walk", pace: 0.32, roam: 3, glide: 0.65, wheel: 0.55, out: "both" },
  water: { about: "Swimming, like ducks and coots", many: [2, 7], shy: 2.4, fast: 14, seats: {water: 9, shore: 1.5}, step: "walk", pace: 0.3, roam: 7, glide: 0, wheel: 0.15, runs: true, out: "both" },
  graze: { about: "Grazing in flocks near water, like geese", many: [4, 10], shy: 2.6, fast: 13, seats: {lawn: 4, shore: 4, water: 2.5}, step: "walk", pace: 0.35, roam: 5, glide: 0.05, wheel: 0.3, runs: true },
  perch: { about: "Drying off on posts, like cormorants and pelicans", many: [1, 3], shy: 5, fast: 12, seats: {lamp: 2, roof: 1, water: 4, shore: 2}, step: "still", pace: 0.2, roam: 5, glide: 0.3, wheel: 0 },
  wader: { about: "Standing still in shallow water, like herons", many: [1, 1], shy: 6, fast: 8, seats: {shore: 8, lawn: 1}, step: "still", pace: 0.3, roam: 4, glide: 0.1, wheel: 0 },
  nightwader: { about: "Like a heron, but out at night", many: [1, 2], shy: 4.5, fast: 8, seats: {shore: 7, tree: 2}, step: "still", pace: 0.25, roam: 3, glide: 0.1, wheel: 0, out: "both" },
  ibis: { about: "Probing lawns in small groups", many: [2, 6], shy: 2.6, fast: 10, seats: {lawn: 8, shore: 2, ground: 1}, step: "walk", pace: 0.4, roam: 5, glide: 0.2, wheel: 0.2 },
  air: { about: "Always in the air, like swifts and swallows", many: [5, 10], shy: 0, fast: 12, seats: {}, step: "still", pace: 0, roam: 0, glide: 0.5, wheel: 1, sky: true },
  soar: { about: "Circling high up, like hawks and vultures", many: [1, 2], shy: 0, fast: 9, seats: {}, step: "still", pace: 0, roam: 0, glide: 0.96, wheel: 1, sky: true },
  owl: { about: "Asleep by day and hunting at night", many: [1, 1], shy: 7, fast: 7, seats: {tree: 6, roof: 2.5, lamp: 2}, step: "still", pace: 0, roam: 0, glide: 0.5, wheel: 0, out: "night" },
} as const satisfies Record<string, Habit>;
export type Way = keyof typeof WAYS;
