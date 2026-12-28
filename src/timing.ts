import { ACT_LIST, HOLD_LIST, type Act, type Hold } from "./names.js";

export interface ActTiming {
  seconds: number;
  hit?: number;
  every?: number;
  stays?: boolean;
  marks?: Record<string, number>;
}

function timeOf(line: string): [string, ActTiming] {
  const [name = "", seconds, ...rest] = line.split(" ");
  const time: ActTiming = { seconds: Number(seconds) };
  for (const part of rest) {
    const [mark = "", at] = part.split("=");
    if (at !== undefined) time.marks = { ...time.marks, [mark]: Number(at) };
    else if (part === "!") time.stays = true;
    else if (part.startsWith("@")) time.hit = Number(part.slice(1));
    else time.every = Number(part.slice(1));
  }
  return [name, time];
}

const kinds = new Map<string, string>(HOLD_LIST.split("|").flatMap((line) => {
  const names = line.split(" ");
  return names.map((name): [string, string] => [name, names[0] ?? name]);
}));
const times = new Map<string, ActTiming>(ACT_LIST.split("|").map(timeOf));

export const HOLDS: readonly string[] = Object.freeze([...kinds.keys()]);
export const ACTS: readonly string[] = Object.freeze([...new Set([...times.keys()].map((key) => key.split(":")[0] ?? key))]);

export function actTiming(name: Act | (string & {}), hold?: Hold | (string & {}) | null): ActTiming | null {
  const own = hold ? times.get(`${name}:${hold}`) ?? times.get(`${name}:${kinds.get(hold) ?? hold}`) : undefined;
  const time = own ?? times.get(name);
  if (!time) return null;
  return time.marks ? { ...time, marks: { ...time.marks } } : { ...time };
}
