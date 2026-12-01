/**
 * Blood pressure rules from the Correspondence Filtering Protocol
 * (Blood Pressure – 24hr and 7 day home BP readings).
 *
 *  - Code the AVERAGE BP reading.
 *  - 7-day readings: ignore the first day.
 *  - Several readings at the same time: use the lowest. The lowest is the
 *    whole reading with the lowest systolic (diastolic breaks a tie).
 *  - 24hr: use the average printed on the report, checked against Home limits.
 *  - Normal only if BOTH systolic and diastolic are BELOW the limit.
 *  - Aged 80 or over uses the "over 80" limits.
 *  - Normal → text patient "BP Readings Received – Good" (no mobile: file).
 *    Abnormal → send to Pharmacist.
 */

export interface Reading {
  sys: number;
  dia: number;
}

export type BpMode = "home" | "ambulatory" | "clinic";

export const LIMITS = {
  home: { over80: { sys: 145, dia: 85 }, under80: { sys: 135, dia: 85 } },
  clinic: { over80: { sys: 150, dia: 90 }, under80: { sys: 140, dia: 90 } },
} as const;

export const NORMAL_TEXT = "BP Readings Received – Good";

/** "142/88, 138 / 91" → readings, plus any fragments that could not be read. */
export function parseReadings(text: string): { readings: Reading[]; errors: string[] } {
  const readings: Reading[] = [];
  const errors: string[] = [];
  const re = /(\d{2,3})\s*\/\s*(\d{2,3})/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const r = { sys: Number(m[1]), dia: Number(m[2]) };
    const bad = validate(r);
    if (bad) errors.push(`${m[0].replace(/\s/g, "")}: ${bad}`);
    else readings.push(r);
  }
  const leftover = text.replace(re, "").replace(/[\s,;]+/g, "");
  if (leftover) errors.push(`Could not read “${leftover.slice(0, 20)}”. Write readings as 142/88`);
  return { readings, errors };
}

export function validate(r: Reading): string | null {
  if (r.sys < 60 || r.sys > 260) return "systolic out of range";
  if (r.dia < 30 || r.dia > 160) return "diastolic out of range";
  if (r.dia >= r.sys) return "diastolic must be lower than systolic";
  return null;
}

/** Several readings at the same time → the one with the lowest systolic. */
export function lowestOf(readings: Reading[]): Reading | null {
  if (!readings.length) return null;
  return readings.reduce((best, r) =>
    r.sys < best.sys || (r.sys === best.sys && r.dia < best.dia) ? r : best,
  );
}

/** Average of the chosen readings, rounded to whole mmHg. */
export function average(readings: Reading[]): Reading | null {
  if (!readings.length) return null;
  const s = readings.reduce((a, r) => a + r.sys, 0) / readings.length;
  const d = readings.reduce((a, r) => a + r.dia, 0) / readings.length;
  return { sys: Math.round(s), dia: Math.round(d) };
}

export function limitFor(mode: BpMode, age: number): Reading {
  const set = mode === "clinic" ? LIMITS.clinic : LIMITS.home;
  return age >= 80 ? set.over80 : set.under80;
}

export function isNormal(avg: Reading, limit: Reading): boolean {
  return avg.sys < limit.sys && avg.dia < limit.dia;
}

export function codeFor(mode: BpMode): string {
  return mode === "clinic" ? "O/E BP reading" : "Home BP reading";
}

/* ----------------------------- home 7-day grid ----------------------------- */

export const DAYS = 7;
export const SLOTS = ["Morning", "Evening"] as const;
export type Grid = string[][]; // [day][slot]

export const emptyGrid = (): Grid => Array.from({ length: DAYS }, () => SLOTS.map(() => ""));

/**
 * Pasted text → grid. One line per time slot, in order (Day 1 morning,
 * Day 1 evening, Day 2 morning…). Readings taken together go on one line.
 * A line may start with "Day 3", "D3", and "AM"/"PM"/"morning"/"evening" to
 * place it explicitly.
 */
export function pasteToGrid(text: string): { grid: Grid; overflow: number } {
  const grid = emptyGrid();
  let cursor = 0;
  let overflow = 0;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!/\d{2,3}\s*\/\s*\d{2,3}/.test(line)) continue;
    const day = /\b(?:day|d)\s*(\d)\b/i.exec(line);
    const slot = /\b(am|morning|pm|evening|eve)\b/i.exec(line);
    let idx = cursor;
    if (day) {
      const d = Number(day[1]) - 1;
      const s = slot ? (/^(am|morning)$/i.test(slot[1]) ? 0 : 1) : 0;
      idx = d * SLOTS.length + s;
      if (!slot && grid[d]?.[0]) idx += 1; // second unlabelled line for a day → evening
    }
    const d = Math.floor(idx / SLOTS.length);
    const s = idx % SLOTS.length;
    if (d >= DAYS) {
      overflow++;
      continue;
    }
    const readings = line.replace(/\b(?:day|d)\s*\d\b/i, "").match(/\d{2,3}\s*\/\s*\d{2,3}/g) ?? [];
    grid[d][s] = [grid[d][s], ...readings.map((r) => r.replace(/\s/g, ""))].filter(Boolean).join(", ");
    cursor = idx + 1;
  }
  return { grid, overflow };
}

export interface SlotResult {
  day: number;
  slot: number;
  readings: Reading[];
  used: Reading | null;
  ignored: boolean;
  errors: string[];
}

export function evaluateGrid(grid: Grid): { slots: SlotResult[]; used: Reading[]; errors: string[] } {
  const slots: SlotResult[] = [];
  grid.forEach((row, day) =>
    row.forEach((text, slot) => {
      const { readings, errors } = parseReadings(text);
      slots.push({ day, slot, readings, used: lowestOf(readings), ignored: day === 0, errors });
    }),
  );
  const used = slots.filter((s) => !s.ignored && s.used).map((s) => s.used as Reading);
  const errors = slots.flatMap((s) =>
    s.errors.map((e) => `Day ${s.day + 1} ${SLOTS[s.slot].toLowerCase()}: ${e}`),
  );
  return { slots, used, errors };
}
