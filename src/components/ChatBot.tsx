/**
 * Protocol assistant: a floating chat that answers from the hub's own data.
 * No AI and no network. Quick-reply buttons walk through fixed menus, and the
 * text box is matched against categories and rules by src/utils/chatMatch.ts.
 */
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { categories, type DocCategory } from "../data/categories";
import { allRules, alwaysUsualGp, outcomeOf, ruleById, type ActionRule, type Outcome } from "../data/filtering";
import { formatUpdateDate, sortedUpdates } from "../data/updates";
import { intentOf, search, type Hit } from "../utils/chatMatch";

/* --------------------------------- model --------------------------------- */

type Action =
  | { type: "menu" }
  | { type: "categories" }
  | { type: "rules" }
  | { type: "bp" }
  | { type: "updates" }
  | { type: "always" }
  | { type: "ask"; q: string }
  | { type: "category"; id: string }
  | { type: "rule"; id: string };

interface Chip {
  label: string;
  action: Action;
  tone?: "primary" | "alarm";
}

type Card =
  | { kind: "category"; cat: DocCategory }
  | { kind: "rule"; rule: ActionRule }
  | { kind: "updates" }
  | { kind: "always" }
  | { kind: "bp" };

interface Msg {
  id: number;
  from: "bot" | "user";
  text?: ReactNode;
  cards?: Card[];
  chips?: Chip[];
  /** Chips laid out as a scrolling list rather than wrapped buttons. */
  list?: boolean;
}

const MAIN_MENU: Chip[] = [
  { label: "Find a filing category", action: { type: "categories" }, tone: "primary" },
  { label: "Coding rule lookup", action: { type: "rules" }, tone: "primary" },
  { label: "BP check", action: { type: "bp" }, tone: "primary" },
  { label: "What's new", action: { type: "updates" }, tone: "primary" },
];

const RULE_EXAMPLES = ["DNA", "MAPPA", "DEXA", "Discharge summary", "2ww", "111 / Out of Hours"];

const OUTCOME: Record<Outcome, { bar: string; label: string; text: string }> = {
  gp: { bar: "#0079c2", label: "To GP", text: "#00548a" },
  file: { bar: "#c3ced8", label: "File", text: "#545555" },
  other: { bar: "#b07c00", label: "Team", text: "#7a5600" },
};

let nextId = 1;
const bot = (m: Omit<Msg, "id" | "from">): Msg => ({ id: nextId++, from: "bot", ...m });
const user = (text: string): Msg => ({ id: nextId++, from: "user", text });

const welcome = (): Msg =>
  bot({
    text: (
      <>
        Hi, I'm the protocol assistant. I answer from the Filing Protocol and the Correspondence
        Filtering Protocol only, word for word. Pick an option or type a letter type, eg{" "}
        <em>“discharge summary”</em> or <em>“smear result”</em>.
      </>
    ),
    chips: MAIN_MENU,
  });

/* ------------------------------- responses ------------------------------- */

function respond(action: Action): Msg[] {
  switch (action.type) {
    case "menu":
      return [bot({ text: "What would you like to do?", chips: MAIN_MENU })];
    case "categories":
      return [
        bot({
          text: "Type what the letter is, or pick a category:",
          list: true,
          chips: categories.map((c) => ({ label: `${c.code} · ${c.title}`, action: { type: "category", id: c.id } })),
        }),
      ];
    case "category": {
      const cat = categories.find((c) => c.id === action.id);
      return cat ? [bot({ cards: [{ kind: "category", cat }], chips: [{ label: "↺ Main menu", action: { type: "menu" } }] })] : [];
    }
    case "rule": {
      const rule = ruleById[action.id];
      return rule ? [bot({ cards: [{ kind: "rule", rule }], chips: [{ label: "↺ Main menu", action: { type: "menu" } }] })] : [];
    }
    case "rules":
      return [
        bot({
          text: `There are ${allRules.length} coding & routing rules. Type a letter type or term, or try one of these:`,
          chips: [
            ...RULE_EXAMPLES.map((q) => ({ label: q, action: { type: "ask", q } as Action })),
            { label: "Always to Usual GP", action: { type: "always" }, tone: "alarm" },
          ],
        }),
      ];
    case "always":
      return [bot({ cards: [{ kind: "always" }], chips: [{ label: "↺ Main menu", action: { type: "menu" } }] })];
    case "bp":
      return [bot({ cards: [{ kind: "bp" }], chips: [{ label: "↺ Main menu", action: { type: "menu" } }] })];
    case "updates":
      return [bot({ cards: [{ kind: "updates" }], chips: [{ label: "↺ Main menu", action: { type: "menu" } }] })];
    case "ask":
      return answer(action.q);
  }
}

function answer(q: string): Msg[] {
  const intent = intentOf(q);
  if (intent === "greeting") return [bot({ text: "Hello! What are you filing today?", chips: MAIN_MENU })];
  if (intent === "thanks") return [bot({ text: "You're welcome. Anything else?", chips: MAIN_MENU })];
  if (intent === "menu") return respond({ type: "menu" });
  if (intent === "bp") return respond({ type: "bp" });
  if (intent === "updates") return respond({ type: "updates" });
  if (intent === "always") return respond({ type: "always" });

  const hits = search(q);
  if (!hits.length) {
    return [
      bot({
        text: (
          <>
            I couldn't find <span className="font-mono">“{q.length > 60 ? q.slice(0, 57) + "…" : q}”</span> in the protocols. Try the letter type,
            specialty or a protocol term. <strong>If in doubt, send to the Usual GP.</strong>
          </>
        ),
        chips: [
          ...["discharge", "outpatient", "results", "safeguarding"].map((x) => ({ label: x, action: { type: "ask", q: x } as Action })),
          { label: "Browse categories", action: { type: "categories" } },
          { label: "Always to Usual GP", action: { type: "always" }, tone: "alarm" },
        ],
      }),
    ];
  }

  const [best, ...others] = hits;
  // A rule card already links its own categories under "Filed as"
  const rest =
    best.kind === "rule"
      ? others.filter((h) => !(h.kind === "category" && h.cat.actionRefs.includes(best.rule.id)))
      : others;
  return [
    bot({
      text: hits.length > 1 ? "Best match:" : undefined,
      cards: [toCard(best)],
      chips: [
        ...rest.map((h) => ({
          label: h.kind === "category" ? `${h.cat.code} · ${h.cat.title}` : h.rule.title,
          action: (h.kind === "category"
            ? { type: "category", id: h.cat.id }
            : { type: "rule", id: h.rule.id }) as Action,
        })),
        { label: "↺ Main menu", action: { type: "menu" } },
      ],
    }),
  ];
}

function toCard(h: Hit): Card {
  return h.kind === "category" ? { kind: "category", cat: h.cat } : { kind: "rule", rule: h.rule };
}

/* --------------------------------- cards --------------------------------- */

function OpenLink({ onClick, children = "Open full protocol" }: { onClick: () => void; children?: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="caption mt-3 inline-flex items-center gap-1 text-nhs transition hover:text-nhs-dark"
    >
      {children} <span aria-hidden>→</span>
    </button>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  if (!value || value === "—") return null;
  return (
    <div className="grid grid-cols-[86px_minmax(0,1fr)] gap-2 py-1">
      <dt className="caption pt-[2px] text-ink-soft">{label}</dt>
      <dd className="text-[13px] leading-snug text-ink">{value}</dd>
    </div>
  );
}

const ACCENT = { alarm: "#da291c", kraft: "#717272", stamp: "#b07c00", nhs: "#0079c2" } as const;

function CategoryCard({ cat, onOpen }: { cat: DocCategory; onOpen: () => void }) {
  return (
    <article className="border border-rule bg-sheet px-3 py-2.5" style={{ borderLeft: `3px solid ${ACCENT[cat.accent]}` }}>
      <p className="caption tabular" style={{ color: ACCENT[cat.accent] }}>
        {cat.code} · Document category
      </p>
      <h4 className="mt-1 text-[15px] font-semibold leading-tight text-ink">{cat.title}</h4>
      <p className="mt-1 text-[12.5px] leading-snug text-ink-soft">{cat.summary}</p>
      {cat.gpAction.hideFromPatientView && (
        <p className="mt-2 border-l-2 border-alarm bg-[#fdf5f4] px-2 py-1 text-[12px] font-medium text-alarm">
          Hide from patient's online view and restrict access first.
        </p>
      )}
      <dl className="mt-2 border-t border-rule pt-1">
        <Row label="Template" value={cat.filing.template} />
        <Row label="Description" value={cat.filing.description} />
        <Row label="Folder" value={cat.filing.folder} />
        <Row label="Review" value={cat.gpAction.createReview} />
        <Row label="Review level" value={cat.gpAction.addReviewLevel} />
        {cat.gpAction.clinicalCodes && <Row label="Codes" value={cat.gpAction.clinicalCodes} />}
      </dl>
      <OpenLink onClick={onOpen} />
    </article>
  );
}

function RuleCardCompact({ rule, onOpen }: { rule: ActionRule; onOpen: () => void }) {
  // Every row and note is shown: a hidden "send to GP" row would be a safety risk
  const rows = rule.rows;
  return (
    <article className="border border-rule bg-sheet px-3 py-2.5">
      <p className="caption text-nhs-dark">Coding &amp; routing rule</p>
      <h4 className="mt-1 text-[15px] font-semibold leading-tight text-ink">{rule.title}</h4>
      {rule.notes?.map((n) => (
        <p key={n} className="mt-1 text-[12.5px] leading-snug text-ink-soft">
          {n}
        </p>
      ))}
      <ul className="mt-2 space-y-1">
        {rows.map((r, i) => {
          const o = OUTCOME[outcomeOf(r.action)];
          return (
            <li key={i} className="border-l-[3px] bg-paper px-2 py-1.5" style={{ borderColor: o.bar }}>
              {r.when && <span className="block text-[12px] leading-snug text-ink-soft">{r.when}</span>}
              <span className="mt-0.5 block text-[13px] font-medium leading-snug text-ink">
                <span className="caption mr-1.5" style={{ color: o.text }}>
                  {o.label} →
                </span>
                {r.action}
              </span>
            </li>
          );
        })}
      </ul>
      {rule.table && (
        <p className="caption mt-2 text-[#7a5600]">
          + Reference table ({rule.table.caption}): open the full protocol
        </p>
      )}
      <OpenLink onClick={onOpen} />
    </article>
  );
}

/* ------------------------------- component ------------------------------- */

export default function ChatBot({
  hidden,
  onOpenCategory,
  onShowRule,
  onOpenBp,
  onOpenUpdates,
  onOpenAlways,
}: {
  /** Hide the launcher while a drawer, the BP calculator or the updates list is open. */
  hidden: boolean;
  onOpenCategory: (c: DocCategory) => void;
  onShowRule: (r: ActionRule) => void;
  onOpenBp: () => void;
  onOpenUpdates: () => void;
  onOpenAlways: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>(() => [welcome()]);
  const [draft, setDraft] = useState("");
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  /** Set when the user closes the chat, so focus goes back to the launcher. */
  const refocusLauncher = useRef(false);

  // Bring the latest question to the top of the log, so a long answer is read
  // from its title down instead of opening scrolled to its last line.
  useEffect(() => {
    const log = logRef.current;
    if (!log) return;
    const asked = log.querySelectorAll<HTMLElement>("[data-from='user']");
    const last = asked[asked.length - 1];
    log.scrollTo({ top: last ? last.offsetTop - 12 : 0, behavior: "smooth" });
  }, [msgs, open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
    else if (refocusLauncher.current) {
      refocusLauncher.current = false;
      launcherRef.current?.focus();
    }
  }, [open]);

  const close = () => {
    refocusLauncher.current = true;
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const push = (...m: Msg[]) => setMsgs((prev) => [...prev, ...m].slice(-60));

  const choose = (chip: Chip) => {
    push(user(chip.label.replace(/^↺\s*/, "")), ...respond(chip.action));
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = draft.trim();
    if (!q) return;
    setDraft("");
    push(user(q), ...answer(q));
  };

  /** Leave the chat open in memory, but get it out of the way of the drawer. */
  const handOff = (fn: () => void) => {
    setOpen(false);
    fn();
  };

  const renderCard = (c: Card, key: number) => {
    switch (c.kind) {
      case "category":
        return <CategoryCard key={key} cat={c.cat} onOpen={() => handOff(() => onOpenCategory(c.cat))} />;
      case "rule": {
        const linked = categories.filter((cat) => cat.actionRefs.includes(c.rule.id));
        return (
          <div key={key} className="space-y-1.5">
            <RuleCardCompact rule={c.rule} onOpen={() => handOff(() => onShowRule(c.rule))} />
            {linked.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="caption text-ink-soft">Filed as</span>
                {linked.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handOff(() => onOpenCategory(cat))}
                    className="caption border border-rule bg-sheet px-2 py-1 text-nhs-dark transition hover:border-nhs"
                  >
                    {cat.code}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      }
      case "always":
        return (
          <article key={key} className="border border-rule border-l-[3px] border-l-alarm bg-[#fdf5f4] px-3 py-2.5">
            <p className="caption text-alarm">Always send to the Usual GP</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[12.5px] leading-snug text-ink">
              {alwaysUsualGp.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
            <OpenLink onClick={() => handOff(onOpenAlways)} />
          </article>
        );
      case "bp":
        return (
          <article key={key} className="border border-rule bg-sheet px-3 py-2.5">
            <p className="caption text-nhs-dark">Tool · Blood pressure calculator</p>
            <p className="mt-1 text-[13px] leading-snug text-ink">
              Enter 7-day home readings (Day 1 is ignored), a 24hr average or in-practice readings. It checks
              them against the age-based limits and tells you what to code and who to send to.
            </p>
            <button
              type="button"
              onClick={() => handOff(onOpenBp)}
              className="caption mt-2.5 border border-nhs bg-nhs px-3 py-2 text-white transition hover:bg-nhs-dark"
            >
              Open BP calculator →
            </button>
          </article>
        );
      case "updates":
        return (
          <article key={key} className="border border-rule bg-sheet px-3 py-2.5">
            <p className="caption text-nhs-dark">Latest updates</p>
            <ul className="mt-1.5 divide-y divide-rule">
              {sortedUpdates.slice(0, 3).map((u) => (
                <li key={u.date + u.title} className="py-1.5">
                  <span className="caption tabular text-ink-soft">
                    {formatUpdateDate(u.date)} · {u.tag}
                  </span>
                  <span className="mt-0.5 block text-[13px] font-medium leading-snug text-ink">{u.title}</span>
                </li>
              ))}
            </ul>
            <OpenLink onClick={() => handOff(onOpenUpdates)}>See all updates</OpenLink>
          </article>
        );
    }
  };

  if (hidden && !open) return null;

  return (
    <>
      {open && (
        <section
          role="dialog"
          data-chat
          aria-label="Protocol assistant"
          className="veil fixed inset-0 z-50 flex h-[100dvh] flex-col bg-paper sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[min(640px,calc(100vh-40px))] sm:w-[400px] sm:border sm:border-rule-strong sm:shadow-[0_22px_60px_-18px_rgba(20,36,51,0.55)]"
        >
          <header className="flex items-center gap-3 border-b border-rule-strong bg-white px-3.5 py-2.5">
            <span aria-hidden className="flex h-8 w-8 items-center justify-center bg-nhs text-white">
              <ChatIcon className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-[14.5px] font-semibold leading-tight text-ink">Protocol assistant</h2>
              <p className="caption truncate text-ink-soft">No AI · from the protocols</p>
            </div>
            <button
              type="button"
              onClick={() => setMsgs([welcome()])}
              className="caption px-1.5 py-1 text-ink-soft transition hover:text-nhs"
              title="Clear the conversation"
            >
              Restart
            </button>
            <button
              type="button"
              onClick={close}
              aria-label="Close assistant"
              className="flex h-8 w-8 items-center justify-center text-ink-soft transition hover:text-alarm"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
              </svg>
            </button>
          </header>

          <div ref={logRef} aria-live="polite" className="thin-scroll relative flex-1 space-y-3 overflow-y-auto px-3.5 py-3.5 [overflow-wrap:anywhere]">
            {msgs.map((m) =>
              m.from === "user" ? (
                <div key={m.id} data-from="user" className="flex justify-end">
                  <p className="max-w-[85%] bg-nhs px-3 py-2 text-[13.5px] leading-snug text-white">{m.text}</p>
                </div>
              ) : (
                <div key={m.id} className="settle max-w-[95%] space-y-2">
                  {m.text && <p className="text-[13.5px] leading-snug text-ink">{m.text}</p>}
                  {m.cards?.map(renderCard)}
                  {m.chips && m.chips.length > 0 && (
                    <div
                      className={
                        m.list
                          ? "thin-scroll flex max-h-[260px] flex-col gap-1 overflow-y-auto border border-rule bg-sheet p-1"
                          : "flex flex-wrap gap-1.5"
                      }
                    >
                      {m.chips.map((c) => (
                        <button
                          key={c.label}
                          type="button"
                          onClick={() => choose(c)}
                          className={
                            m.list
                              ? "px-2 py-1.5 text-left text-[13px] text-ink transition hover:bg-nhs-wash hover:text-nhs-dark"
                              : `border px-2.5 py-1.5 text-[12.5px] font-medium transition ${
                                  c.tone === "primary"
                                    ? "border-nhs bg-nhs-wash text-nhs-dark hover:bg-nhs hover:text-white"
                                    : c.tone === "alarm"
                                      ? "border-alarm/50 bg-[#fdf5f4] text-alarm hover:border-alarm"
                                      : "border-rule bg-sheet text-ink-soft hover:border-nhs hover:text-nhs-dark"
                                }`
                          }
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ),
            )}
          </div>

          <form onSubmit={submit} className="flex gap-2 border-t border-rule-strong bg-white p-2.5">
            <input
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="eg smear result, DNA child, MAPPA…"
              aria-label="Ask the protocol assistant"
              className="min-w-0 flex-1 border border-rule bg-sheet px-3 py-2.5 text-[14px] text-ink placeholder:text-ink-soft/80 focus:border-nhs focus:outline-none"
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              className="caption border border-nhs bg-nhs px-3.5 text-white transition hover:bg-nhs-dark disabled:border-rule disabled:bg-rule disabled:text-ink-soft"
            >
              Ask
            </button>
          </form>
        </section>
      )}

      {!open && (
        <button
          ref={launcherRef}
          data-chat
          title="Ask the protocol"
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open protocol assistant"
          className="veil fixed bottom-4 right-4 z-30 flex items-center gap-2 border border-nhs-dark bg-nhs p-3 text-white xl:py-3 xl:pl-3.5 xl:pr-4 shadow-[0_14px_34px_-12px_rgba(0,84,138,0.7)] transition hover:bg-nhs-dark sm:bottom-5 sm:right-5"
        >
          <ChatIcon className="h-5 w-5" />
          <span className="caption hidden xl:inline">Ask the protocol</span>
        </button>
      )}
    </>
  );
}

function ChatIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M4 5h16v11H9l-5 4V5z" strokeLinejoin="round" />
      <path d="M8 9.5h8M8 12.5h5" strokeLinecap="round" />
    </svg>
  );
}
