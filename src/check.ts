import { type Bird, catalogOf, PARTS, plain, SHAPES, SIZES, TRAITS } from "./birds.js";
import { WAYS } from "./ways.js";

const FIELDS = ["id", "name", "scientific", "alsoCalled", "parent", "formOf", "share", "typical", "way", "shape", "paint", "size", "sizeFrom"];
const text = (v: unknown, most = 80) => typeof v === "string" && v.trim() !== "" && v.length <= most, isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** What is wrong with a list of birds, one line for each problem. `file` is the name of the file that each came from. */
export function checkBirds(list: readonly { file: string; bird: unknown }[]): string[] {
  const bad: string[] = [], sound = list.filter((e): e is { file: string; bird: Bird } => isRecord(e.bird)), catalog = catalogOf(sound.map((e) => e.bird)), owner = new Map<string, string>();
  for (const { file, bird: b } of list as { file: string; bird: Bird }[]) {
    const say = (m: string) => bad.push(`birds/${file}: ${m}`);
    if (!isRecord(b)) { say("isn't valid JSON. Look for a missing quote or an extra comma"); continue; }
    if (!/^[a-z0-9-]+$/.test(b.id ?? "") || file !== `${b.id}.json`) say('"id" must be simple, such as song-thrush, and match the file name');
    for (const k of Object.keys(b)) if (!FIELDS.includes(k)) say(`"${k}" isn't a field we use`);
    if (!text(b.name)) say('needs "name"');
    const group = !b.formOf && !b.size && !b.paint;
    if (b.formOf) {
      const of = catalog.byId.get(b.formOf);
      if (!of || of.formOf || !of.size) say(`"formOf" must be a species in the catalog, and "${b.formOf}" isn't`);
      if (b.parent || b.scientific) say('a form takes "parent" and "scientific" from its species, so leave them out');
      if (!b.paint) say('a form needs its own "paint"');
    } else {
      if (!text(b.scientific)) say('needs "scientific"');
      if (b.parent ? !catalog.byId.has(b.parent) : !group) say(b.parent ? `its parent "${b.parent}" isn't in the catalog` : 'needs "parent", its family, such as corvidae');
      const over = catalog.byId.get(b.parent ?? "");
      if (over && (over.size || over.formOf)) say(`its parent "${b.parent}" must be a family or an order`);
      if (!group && over && !over.typical) say(`its parent "${b.parent}" must be a family, not an order`);
      if (!group && !b.size) say('needs "size", its measurements');
      if (!group && !b.paint && !b.typical) say('needs "paint", its colors');
    }
    if (b.typical !== undefined && !catalog.byId.has(b.typical)) say(`its typical bird "${b.typical}" isn't in the catalog`);
    if (b.share !== undefined && !(b.share > 0)) say('"share" must be above 0');
    if (b.way !== undefined && !Object.hasOwn(WAYS, b.way)) say(`"way" must be one of ${Object.keys(WAYS).join(", ")}`);
    if (b.shape !== undefined) if (!isRecord(b.shape)) say('"shape" must be a list of numbers by name'); else for (const [k, v] of Object.entries(b.shape)) {
      if (Object.hasOwn(TRAITS, k)) { if (typeof v !== "boolean") say(`"${k}" in "shape" must be true or false`); continue; }
      const range = Object.hasOwn(SHAPES, k) && SHAPES[k as keyof typeof SHAPES];
      if (!range) say(`"${k}" isn't a shape we use`);
      else if (typeof v !== "number" || !(v >= range[0] && v <= range[1])) say(`"${k}" in "shape" must be between ${range[0]} and ${range[1]}`);
    }
    if (b.paint !== undefined) if (!isRecord(b.paint)) say('"paint" must be a list of colors by name'); else {
      for (const [k, v] of Object.entries(b.paint)) { if (!Object.hasOwn(PARTS, k)) say(`"${k}" isn't a part we color`); if (!/^#[0-9a-f]{6}$/.test(String(v))) say(`the color of "${k}" must look like #8a909a`); }
      for (const k of ["body", "beak", "legs"]) if (!Object.hasOwn(b.paint, k)) say(`"paint" needs "${k}"`);
    }
    if (b.size !== undefined) if (!isRecord(b.size)) say('"size" must be a list of measurements by name'); else {
      for (const k of Object.keys(b.size)) if (!Object.hasOwn(SIZES, k)) say(`"${k}" isn't a measurement we use`);
      for (const k of Object.keys(SIZES)) if (!(Number(b.size[k as keyof typeof SIZES]) > 0 && Number(b.size[k as keyof typeof SIZES]) < 100000)) say(`"size" needs "${k}", ${k === "weight" ? "in grams" : "in millimeters"}`);
      if (!/^(AVONET$|estimated from .+|https:\/\/\S+$)/.test(b.sizeFrom ?? "")) say('"sizeFrom" must be AVONET, the address of the page with its measurements, or "estimated from" and a relative');
    }
    if (b.alsoCalled !== undefined && (!Array.isArray(b.alsoCalled) || b.alsoCalled.some((n) => !text(n)))) say('"alsoCalled" must be a list of names');
    // Only scientific names must be its own. Common names are shared more often.
    else if (!b.formOf) for (const n of [b.scientific, ...(b.alsoCalled ?? [])]) if (typeof n === "string") {
      const k = plain(n), had = owner.get(k);
      if (had && had !== b.id) say(`"${n}" already belongs to ${had}`); else owner.set(k, b.id);
    }
  }
  return bad;
}
