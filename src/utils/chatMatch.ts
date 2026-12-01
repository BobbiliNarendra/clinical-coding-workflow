/**
 * ---------------------------------------------------------------------------
 * CHAT ASSISTANT — rule-based matching (no AI, no network)
 * ---------------------------------------------------------------------------
 * Scores every document category (categories.ts) and every coding & routing
 * rule (filtering.ts) against the words typed into the chat box.
 *
 *   • Each field has a weight: title and keywords count most, body text least.
 *   • A word matches exactly, by prefix ("disch" → discharge), or with a small
 *     typo ("dischrage" → discharge). Exact matches score highest.
 *   • Common filler words ("where", "do", "I", "file"…) are ignored.
 *   • SYNONYMS below map everyday words to the protocol's wording.
 *
 * The same question always gives the same answer, and every answer is protocol
 * text exactly as written in the data files.
 *
 * TO TEACH IT A NEW WORD
 *   Add it to SYNONYMS (word → protocol words), or add it to the `keywords`
 *   of the category or rule in the data files.
 * ---------------------------------------------------------------------------
 */
import { categories, type DocCategory } from "../data/categories";
import { allRules, type ActionRule } from "../data/filtering";

/** Everyday word → words the protocol uses. Lowercase. */
export const SYNONYMS: Record<string, string[]> = {
  bloods: ["blood", "result", "pathology"],
  blood: ["result", "pathology"],
  ed: ["ae", "emergency"],
  emergency: ["ae"],
  casualty: ["ae"],
  minor: ["miu", "utc"],
  bp: ["blood", "pressure"],
  hypertension: ["blood", "pressure"],
  dna: ["attend"],
  missed: ["dna", "attend"],
  smear: ["cervical", "colposcopy"],
  xray: ["ray", "radiology", "imaging"],
  scan: ["imaging", "radiology"],
  mri: ["imaging", "radiology"],
  ct: ["imaging", "radiology"],
  cancer: ["2ww", "oncology"],
  urgent: ["2ww"],
  mental: ["psychiatry", "camhs"],
  psych: ["psychiatry", "mental"],
  died: ["death", "deceased"],
  death: ["died", "deceased"],
  meds: ["medication", "prescription"],
  medicine: ["medication", "prescription"],
  script: ["prescription"],
  op: ["outpatient", "clinic"],
  clinic: ["outpatient"],
  inpatient: ["discharge"],
  baby: ["newborn", "child"],
  kid: ["child"],
  children: ["child"],
  vaccine: ["vaccination", "immunisation"],
  jab: ["vaccination", "immunisation"],
  pharmacy: ["pharmacist"],
  osteoporosis: ["dexa"],
  police: ["mappa", "safeguarding"],
};

const STOPWORDS = new Set(
  (
    "a an the and or of to for in on at by is it its i im do does did done what whats where which who whom how " +
    "when why should shall would could can may might must we our my me you your this that these those with from " +
    "about into be been being are was were get got there here any some please need needs want help " +
    "file filed filing files letter letters document documents doc docs send sent go goes code coded coding " +
    "type kind sort tell show find look up has have had if then than so just only"
  ).split(" "),
);

/* ------------------------------- tokenising ------------------------------- */

// Stemmed copies, built once (declared below `tokens`, used lazily)
let STOP: Set<string>;
let SYN: Record<string, string[]>;

/** Lowercase words; "A&E" → "ae", "x-ray" → "xray". */
export function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/&/g, "")
    .replace(/x-ray/g, "xray")
    .match(/[a-z0-9]+/g)
    ?.map(stem) ?? [];
}

/** Light plural folding so "summary" and "summaries" match exactly. */
function stem(w: string): string {
  if (w.length > 4 && w.endsWith("ies")) return w.slice(0, -3) + "y";
  if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss") && !w.endsWith("us")) return w.slice(0, -1);
  return w;
}

function queryTerms(q: string): { term: string; synonym: boolean }[] {
  const base = tokens(q).filter((t) => !STOP.has(t) && (t.length > 1 || /\d/.test(t)));
  const seen = new Set<string>();
  const out: { term: string; synonym: boolean }[] = [];
  for (const t of base) {
    if (!seen.has(t)) {
      seen.add(t);
      out.push({ term: t, synonym: false });
    }
  }
  for (const t of base) {
    for (const s of SYN[t] ?? []) {
      if (!seen.has(s)) {
        seen.add(s);
        out.push({ term: s, synonym: true });
      }
    }
  }
  return out;
}

/** Edit distance with an early exit once it passes `max`. */
function within(a: string, b: string, max: number): boolean {
  if (Math.abs(a.length - b.length) > max) return false;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > max) return false;
    prev = cur;
  }
  return prev[b.length] <= max;
}

/** 1 = exact, 0.75 = prefix, 0.55 = typo, 0 = no match. */
function wordMatch(q: string, w: string): number {
  if (q === w) return 1;
  if (q.length >= 3 && w.startsWith(q)) return 0.75;
  if (w.length >= 4 && q.length > w.length && q.startsWith(w)) return 0.6; // "discharges" → discharge
  if (q.length >= 4 && w.length >= 4 && /^[a-z]+$/.test(q)) {
    const max = q.length >= 8 ? 2 : 1;
    if (within(q, w, max)) return 0.55;
  }
  return 0;
}

/* -------------------------------- indexing -------------------------------- */

interface Field {
  weight: number;
  words: Set<string>;
}

type Target = { kind: "category"; cat: DocCategory } | { kind: "rule"; rule: ActionRule };

export type Hit = Target & { score: number };

interface Entry {
  hit: Target;
  fields: Field[];
  /** Whole text, for an exact-phrase bonus. */
  text: string;
}

const field = (weight: number, ...text: string[]): Field => ({
  weight,
  words: new Set(tokens(text.join(" "))),
});

const INDEX: Entry[] = [
  ...categories.map((c): Entry => {
    const fields = [
      field(5, c.title, c.code),
      field(4, c.keywords.join(" ")),
      field(2, c.summary, c.filing.description, c.source),
      field(1, c.filing.template, c.filing.folder, c.filing.organisation, c.filing.department, c.gpAction.createReview),
    ];
    return {
      hit: { kind: "category", cat: c },
      fields,
      text: tokens([c.title, c.keywords.join(" "), c.summary].join(" ")).join(" "),
    };
  }),
  ...allRules.map((r): Entry => {
    const fields = [
      field(5, r.title),
      field(4, (r.keywords ?? []).join(" ")),
      field(1.5, ...r.rows.map((x) => `${x.when} ${x.action}`), ...(r.notes ?? [])),
    ];
    return {
      hit: { kind: "rule", rule: r },
      fields,
      text: tokens([r.title, (r.keywords ?? []).join(" ")].join(" ")).join(" "),
    };
  }),
];

STOP = new Set([...STOPWORDS].flatMap((w) => tokens(w)));
SYN = Object.fromEntries(
  Object.entries(SYNONYMS).map(([k, v]) => [tokens(k)[0] ?? k, v.flatMap((x) => tokens(x))]),
);

/** How many entries contain each word: rare words count for more. */
const DF = new Map<string, number>();
for (const e of INDEX) {
  const all = new Set(e.fields.flatMap((f) => [...f.words]));
  for (const w of all) DF.set(w, (DF.get(w) ?? 0) + 1);
}
const N = INDEX.length;
const rarity = (w: string) => Math.log(1 + N / (DF.get(w) ?? 1)) / Math.log(1 + N);

/* -------------------------------- searching ------------------------------- */

/**
 * Best matches for a free-text question, highest score first.
 * Empty when nothing in the protocols matches well enough.
 */
export function search(query: string, limit = 3): Hit[] {
  // "CC-07" or "cc7" → that category, directly
  const code = query.match(/\bcc[-\s]?(\d{1,2})\b/i);
  if (code) {
    const want = `CC-${code[1].padStart(2, "0")}`;
    const cat = categories.find((c) => c.code.toUpperCase() === want);
    if (cat) return [{ kind: "category", cat, score: 100 }];
  }

  const terms = queryTerms(query);
  if (!terms.length) return [];
  const phrase = tokens(query).filter((t) => !STOP.has(t)).join(" ");

  const scored: Hit[] = [];
  for (const e of INDEX) {
    let score = 0;
    let matchedOwn = 0;
    const titleHit = new Set<string>();
    for (const { term, synonym } of terms) {
      let best = 0;
      for (const [fi, f] of e.fields.entries()) {
        if (f.weight <= best) continue;
        let m = 0;
        let hitWord = term;
        if (f.words.has(term)) m = 1;
        else for (const w of f.words) {
          const v = wordMatch(term, w);
          if (v > m) {
            m = v;
            hitWord = w;
          }
        }
        const v = f.weight * m * rarity(hitWord);
        if (v > best) best = v;
        if (fi === 0 && m > 0) titleHit.add(hitWord);
      }
      if (best > 0) {
        score += synonym ? best * 0.6 : best;
        if (!synonym) matchedOwn++;
      }
    }
    if (score === 0) continue;
    // Reward entries that match more of the words the user typed
    const own = terms.filter((t) => !t.synonym).length;
    if (own > 1) score *= 0.6 + 0.4 * (matchedOwn / own);
    if (phrase.includes(" ") && e.text.includes(phrase)) score += 3;
    // Prefer entries whose title the question covers fully ("discharge summary"
    // → "Discharge summaries", not "Duplicate letter / discharge summary / report")
    const titleWords = e.fields[0].words;
    if (titleHit.size) score += 2.5 * (titleHit.size / titleWords.size);
    scored.push({ ...e.hit, score });
  }

  // "Where do I file…" wants a filing category; "who / send / code…" wants a rule
  const raw = query.toLowerCase();
  const wantsFiling = /\b(file|filed|filing|folder|template|where)\b/.test(raw);
  const wantsRule = /\b(code|coded|coding|send|route|routing|who|action)\b/.test(raw);
  if (wantsFiling !== wantsRule) {
    for (const h of scored) if ((h.kind === "category") === wantsFiling) h.score *= 1.35;
  }

  scored.sort((a, b) => b.score - a.score);
  if (!scored.length) return [];

  // Keep only results reasonably close to the best one
  const top = scored[0].score;
  if (top < 1.6) return [];
  return scored.filter((h) => h.score >= Math.max(1.6, top * 0.45)).slice(0, limit);
}

/* ------------------------------- intents ------------------------------- */

export type Intent = "greeting" | "menu" | "bp" | "updates" | "always" | "thanks" | null;

/** Fixed phrases that open a tool or menu instead of searching. */
export function intentOf(query: string): Intent {
  const q = query.toLowerCase().trim().replace(/[?!.]+$/, "");
  if (/^(hi|hello|hey|hiya|good (morning|afternoon|evening))\b/.test(q)) return "greeting";
  if (/^(help|menu|start|options|start again|restart)$/.test(q)) return "menu";
  if (/^(thanks|thank you|cheers|ta|ok|okay|great)\b/.test(q)) return "thanks";
  if (/\b(bp|blood pressure)\b.*\b(calc|calculator|check|reading|readings|average)\b|^(bp|bp check|bp calculator|blood pressure)$/.test(q))
    return "bp";
  if (/\b(what'?s new|whats new|updates?|changelog|change log|latest changes|recent changes)\b/.test(q)) return "updates";
  if (/\b(always (to |send to )?(the )?(usual )?gp|red list|always gp|in doubt)\b/.test(q)) return "always";
  return null;
}

/* ------------------------- main search box filter ------------------------- */

/** Only true filler words: in the search box "letter", "code" etc still count. */
const FILLER = new Set(
  "a an the and or of to for in on at by is it i do does what where how who which with from my me we our please".split(" "),
);

const wordCache = new Map<string, string[]>();
function wordsOf(text: string): string[] {
  let w = wordCache.get(text);
  if (!w) {
    w = [...new Set(tokens(text))];
    wordCache.set(text, w);
  }
  return w;
}

/** Search-box version of wordMatch: also lets short terms ("ed", "11") prefix-match. */
function boxMatch(q: string, w: string): number {
  if (q.length === 2 && w.startsWith(q)) return q === w ? 1 : 0.5;
  return wordMatch(q, w);
}

/**
 * Build a filter for the main search box.
 * Every word typed must match somewhere (any order, typos and plurals allowed,
 * everyday synonyms accepted). Returns a score (higher = better), 0 for no
 * match, or null when the query is empty. Plain substring matches are always
 * kept, so nothing the old exact search found is lost.
 */
export function makeFilter(query: string): ((text: string, title?: string) => number) | null {
  const raw = query.trim().toLowerCase();
  if (!raw) return null;
  const terms = [...new Set(tokens(raw))].filter((t) => !FILLER.has(t));

  return (text, title = "") => {
    const lower = text.toLowerCase();
    const substring = lower.includes(raw);
    if (!terms.length) return substring ? 1 : 0;

    const words = wordsOf(text);
    const titleWords = title ? wordsOf(title) : [];
    let score = 0;
    for (const t of terms) {
      let best = 0;
      for (const w of words) {
        const m = boxMatch(t, w);
        if (m > best) best = m;
        if (best === 1) break;
      }
      if (best < 1) {
        for (const s of SYN[t] ?? []) if (words.includes(s)) best = Math.max(best, 0.7);
      }
      if (best === 0) return substring ? 1 : 0;
      const inTitle = titleWords.some((w) => boxMatch(t, w) > 0);
      score += best * (inTitle ? 2 : 1);
    }
    return score + (substring ? 1 : 0);
  };
}
