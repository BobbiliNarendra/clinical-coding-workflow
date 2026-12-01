import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { categories, type DocCategory } from "./data/categories";
import Rail, { Logo, type NavTarget } from "./components/Rail";
import Drawer from "./components/Drawer";
import BpCalculator from "./components/BpCalculator";
import ChatBot from "./components/ChatBot";
import UpdatesBell, { countUnseen, markAllSeen, readSeen } from "./components/Updates";
import { SpecimenPreview } from "./components/Specimen";
import { ActionsAZ, AlwaysUsualGp, RuleResults, WorkflowNotes } from "./components/Filtering";
import { allRules, alwaysUsualGp, ruleById, ruleText, type ActionRule } from "./data/filtering";
import { formatUpdateDate, lastUpdated } from "./data/updates";
// ?inline embeds the photographs in the built page so it stands alone
import { makeFilter } from "./utils/chatMatch";
import intrayImg from "./assets/intray.webp?inline";

/* ------------------------------- search ------------------------------- */
function haystack(c: DocCategory) {
  return [
    c.code,
    c.title,
    c.source,
    c.summary,
    c.keywords.join(" "),
    c.filing.template,
    c.filing.description,
    c.filing.organisation,
    c.filing.department,
    c.filing.folder,
    c.gpAction.createReview,
    c.gpAction.addReviewLevel,
    c.workflow.map((w) => `${w.title} ${w.detail}`).join(" "),
    c.actionRefs.map((id) => (ruleById[id] ? ruleText(ruleById[id]) : "")).join(" "),
  ]
    .join(" ")
    .toLowerCase();
}

const HAYSTACKS = new Map(categories.map((c) => [c.id, haystack(c)]));

/** Keep items that score above 0, best first (ties keep protocol order). */
function rank<T>(items: T[], score: (item: T) => number): T[] {
  return items
    .map((item, i) => ({ item, i, s: score(item) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map((x) => x.item);
}

/* ------------------------------- routing ------------------------------- */
/*
 * The URL hash mirrors what is on screen, so any protocol can be bookmarked or
 * shared, and the browser's Back button closes the drawer instead of leaving.
 *   #/discharge-summaries            a category open on the dashboard
 *   #/protocol                       the protocol reference screen
 *   #/protocol/ed-letters            a category opened from that screen
 *   #/bp-calculator                  the BP calculator
 * Works from a file:// copy of the page too.
 */
type Route = { view: "dashboard" | "protocol"; cat: DocCategory | null; bp: boolean };

function readRoute(): Route {
  const parts = window.location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  return {
    view: parts.includes("protocol") ? "protocol" : "dashboard",
    cat: categories.find((c) => parts.includes(c.id)) ?? null,
    bp: parts.includes("bp-calculator"),
  };
}

function hashOf(r: Route): string {
  const parts = [r.view === "protocol" && "protocol", r.cat?.id, r.bp && "bp-calculator"].filter(Boolean);
  return parts.length ? `#/${parts.join("/")}` : "";
}

const activeOf = (r: Route): NavTarget => (r.cat?.id ?? (r.view === "protocol" ? "protocol" : "dashboard")) as NavTarget;

const BASE_TITLE = document.title;

const RAIL_KEY = "hub:rail-open";

function readRailOpen(): boolean {
  try {
    return localStorage.getItem(RAIL_KEY) !== "0";
  } catch {
    return true;
  }
}

/* ------------------------------ docket cell ---------------------------- */
function Docket({
  cat,
  index,
  onOpen,
}: {
  cat: DocCategory;
  index: number;
  onOpen: (c: DocCategory) => void;
}) {
  const accent =
    cat.accent === "alarm"
      ? "#da291c"
      : cat.accent === "kraft"
        ? "#717272"
        : cat.accent === "stamp"
          ? "#b07c00"
          : "#0079c2";

  return (
    <div
      className="settle group relative flex gap-3.5 border-b border-rule px-3 py-4 transition-colors duration-200 hover:bg-sheet sm:px-4 xl:border-r xl:[&:nth-child(2n)]:border-r-0"
      style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
    >
      <span
        aria-hidden
        className="absolute left-0 top-0 h-full w-[3px] origin-top scale-y-0 transition-transform duration-300 group-hover:scale-y-100"
        style={{ background: accent }}
      />

      <SpecimenPreview cat={cat} className="h-[116px] w-[82px] shrink-0" label="Click to enlarge" />

      <button
        type="button"
        onClick={() => onOpen(cat)}
        className="flex min-w-0 flex-1 items-start gap-3 text-left"
      >
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="caption tabular" style={{ color: accent }}>
              {cat.code}
            </span>
            <span aria-hidden className="h-px flex-1 bg-rule" />
            <span className="caption hidden text-ink-soft sm:inline">
              {cat.source.split("·")[0].trim()}
            </span>
          </span>

          <span className="mt-1.5 block text-[17px] font-semibold leading-tight tracking-tight text-ink transition-colors group-hover:text-nhs-dark sm:text-[18px]">
            {cat.title}
          </span>

          <span className="mt-1 block text-[13px] leading-snug text-ink-soft">{cat.summary}</span>

          <span className="caption mt-2.5 inline-block text-nhs/75 transition-colors duration-200 group-hover:text-nhs-dark group-focus-visible:text-nhs-dark">
            Open protocol →
          </span>
        </span>

        <svg
          viewBox="0 0 24 24"
          className="mt-1 h-4 w-4 shrink-0 text-rule-strong transition-all duration-200 group-hover:translate-x-1 group-hover:text-nhs"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          aria-hidden
        >
          <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </div>
  );
}

/* -------------------------------- app --------------------------------- */
export default function App() {
  const [initial] = useState(readRoute);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<NavTarget>(() => activeOf(initial));
  /** Main screen: the in-tray dashboard, or the protocol reference. */
  const [view, setView] = useState<"dashboard" | "protocol">(initial.view);
  const [openCat, setOpenCat] = useState<DocCategory | null>(initial.cat);
  const [railOpen, setRailOpen] = useState(readRailOpen);
  const [updatesOpen, setUpdatesOpen] = useState(false);
  const [bpOpen, setBpOpen] = useState(initial.bp);
  const [seen, setSeen] = useState(readSeen);
  /** Seen-date from before the bell was opened, so new items stay highlighted. */
  const [seenAtOpen, setSeenAtOpen] = useState(seen);
  const unseen = countUnseen(seen);

  useEffect(() => {
    try {
      localStorage.setItem(RAIL_KEY, railOpen ? "1" : "0");
    } catch {
      /* storage unavailable */
    }
  }, [railOpen]);

  // Screen → URL: each change of screen is a history entry
  useEffect(() => {
    const want = hashOf({ view, cat: openCat, bp: bpOpen });
    const have = window.location.hash === "#" ? "" : window.location.hash;
    if (want !== have) {
      history.pushState(null, "", want || window.location.pathname + window.location.search);
    }
    document.title = openCat
      ? `${openCat.code} ${openCat.title} · ${BASE_TITLE}`
      : bpOpen
        ? `Blood pressure calculator · ${BASE_TITLE}`
        : view === "protocol"
          ? `Protocol reference · ${BASE_TITLE}`
          : BASE_TITLE;
  }, [view, openCat, bpOpen]);

  // "/" jumps to the search box from anywhere (as on GitHub, Gmail, GOV.UK)
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (document.querySelector("[aria-modal='true']")) return;
      e.preventDefault();
      searchRef.current?.focus();
      searchRef.current?.select();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // URL → screen: Back / Forward, or a link pasted into the address bar
  useEffect(() => {
    const onPop = () => {
      const r = readRoute();
      setView(r.view);
      setOpenCat(r.cat);
      setBpOpen(r.bp);
      setActive(activeOf(r));
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const toggleUpdates = useCallback(
    (open: boolean) => {
      if (open) {
        setSeenAtOpen(seen);
        setSeen(markAllSeen());
      }
      setUpdatesOpen(open);
    },
    [seen],
  );

  const results = useMemo(() => {
    const match = makeFilter(query);
    if (!match) return categories;
    return rank(categories, (c) => match(HAYSTACKS.get(c.id) ?? "", `${c.code} ${c.title}`));
  }, [query]);

  const closeBp = useCallback(() => setBpOpen(false), []);

  const ruleResults = useMemo(() => {
    const match = makeFilter(query);
    if (!match) return allRules;
    return rank(allRules, (r) => match(ruleText(r), r.title));
  }, [query]);

  const linkedTo = useCallback(
    (id: string) => categories.filter((c) => c.actionRefs.includes(id)),
    [],
  );

  const openCategory = (cat: DocCategory) => {
    setActive(cat.id);
    setOpenCat(cat);
  };

  const goTo = (t: NavTarget) => {
    if (t === "updates") {
      toggleUpdates(true);
      return;
    }
    if (t === "bp-calculator") {
      setOpenCat(null);
      setBpOpen(true);
      return;
    }
    setActive(t);
    if (t === "dashboard" || t === "protocol") {
      setOpenCat(null);
      setView(t);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const cat = categories.find((c) => c.id === t);
    if (cat) setOpenCat(cat);
  };

  /** From the chat: show one rule on the protocol reference screen. */
  const showRule = (r: ActionRule) => {
    setOpenCat(null);
    setBpOpen(false);
    setActive("protocol");
    setView("protocol");
    setQuery(r.title);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /** From the chat: the red always-to-GP list on the protocol screen. */
  const showAlways = () => {
    setQuery("");
    goTo("protocol");
  };

  const hasQuery = query.trim().length > 0;
  const atHome = view === "dashboard" && !hasQuery && !openCat;

  /** Back to the default page: dashboard, no search, nothing open. */
  const goHome = () => {
    setQuery("");
    setUpdatesOpen(false);
    setBpOpen(false);
    goTo("dashboard");
  };

  return (
    <div className="min-h-screen">
      <Rail
        active={active}
        onNav={goTo}
        open={railOpen}
        onToggle={() => setRailOpen((v) => !v)}
        unseen={unseen}
      />

      <main className={`transition-[padding] duration-300 ease-out ${railOpen ? "lg:pl-[276px]" : "lg:pl-0"}`}>
        {/* ============================ HERO ============================ */}
        {view === "dashboard" ? (
        <section className="relative isolate overflow-hidden border-b border-rule-strong">
          <img
            src={intrayImg}
            alt=""
            aria-hidden
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div
            aria-hidden
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(102deg,#f4f7fa 0%,#f4f7fa 40%,rgba(244,247,250,0.94) 58%,rgba(244,247,250,0.55) 78%,rgba(244,247,250,0.3) 100%)",
            }}
          />
          <div
            aria-hidden
            className="absolute inset-0 opacity-[0.5] mix-blend-multiply"
            style={{
              backgroundImage:
                "repeating-linear-gradient(0deg,rgba(20,36,51,0.05) 0 1px,transparent 1px 34px)",
            }}
          />

          <div className="relative px-4 pb-7 pt-8 sm:px-6 sm:pt-10 lg:px-10 lg:pb-10 lg:pt-14">
            <p className="caption text-nhs-dark">
              Testvale Surgery · Clinical Coding Department · NHS primary care
            </p>

            <h1 className="mt-3 text-[34px] font-bold leading-[1.03] tracking-[-0.02em] text-ink sm:text-[46px] lg:text-[58px]">
              Identify the letter.
              <br />
              Follow the protocol.
              <br />
              <span className="relative inline-block">
                <span className="relative z-10">File it right.</span>
                <span aria-hidden className="absolute inset-x-0 bottom-1.5 z-0 h-3 bg-[#bfe0f5] lg:h-4" />
              </span>
            </h1>

            <p className="mt-4 max-w-[54ch] text-[14.5px] leading-relaxed text-ink-soft sm:text-[15.5px]">
              The Clinical Coding Department's internal reference for every clinical document
              arriving at Testvale Surgery, from clinic letters and discharge summaries to results
              and safeguarding notices, following the practice Filing Protocol. Recognise what you are holding, apply the coding protocol, file it into the
              patient's GP record under the correct document type, and forward it to a GP when the
              practice procedure requires it.
            </p>

            <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-4 border-t border-rule-strong pt-4">
              {[
                ["Document categories", String(categories.length).padStart(2, "0")],
                ["Coding & routing rules", String(allRules.length).padStart(2, "0")],
                ["Hidden from patient view", String(categories.filter((c) => c.gpAction.hideFromPatientView).length).padStart(2, "0")],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="caption text-kraft-deep">{label}</dt>
                  <dd className="tabular mt-0.5 font-mono text-[26px] font-medium leading-none text-nhs-dark">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
        ) : (
          <header className="border-b border-rule-strong bg-white px-4 pb-6 pt-8 sm:px-6 lg:px-10 lg:pt-10">
            <p className="caption text-nhs-dark">Correspondence Filtering Protocol · updated November 2026</p>
            <h1 className="mt-2 text-[30px] font-bold leading-[1.08] tracking-[-0.015em] text-ink sm:text-[38px]">
              Protocol reference
            </h1>
            <p className="mt-3 max-w-[62ch] text-[14.5px] leading-relaxed text-ink-soft">
              What to code and who each letter goes to. Check the red list first, then find the letter type
              in the A–Z. If in any doubt, send to the patient's Usual GP.
            </p>
          </header>
        )}

        {/* ======================= SEARCH (top of dashboard) ======================= */}
        <div
          id="dashboard"
          className="sticky top-[53px] z-20 scroll-mt-[148px] border-b border-rule-strong bg-paper/95 backdrop-blur lg:top-0 lg:scroll-mt-0"
        >
          <div className="flex flex-col gap-2.5 px-3 py-3 sm:flex-row sm:items-center sm:gap-4 sm:px-4">
            <div className="flex flex-1 items-center gap-2.5">
            {!railOpen && (
              <button
                type="button"
                onClick={() => setRailOpen(true)}
                aria-label="Open side panel"
                title="Open side panel"
                className="hidden h-[42px] w-[42px] shrink-0 items-center justify-center border border-rule bg-sheet text-ink-soft transition hover:border-nhs hover:text-nhs lg:flex"
              >
                <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <rect x="3" y="4" width="18" height="16" rx="1" />
                  <path d="M9 4v16" />
                  <path d="M13 10l2 2-2 2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            )}
            <button
              type="button"
              onClick={goHome}
              aria-label="Home: back to the dashboard"
              aria-current={atHome ? "page" : undefined}
              title="Home"
              className={`flex h-[42px] w-[42px] shrink-0 items-center justify-center border transition ${
                atHome
                  ? "border-nhs bg-nhs-wash text-nhs"
                  : "border-rule bg-sheet text-ink-soft hover:border-nhs hover:text-nhs"
              }`}
            >
              <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="M3.5 11L12 4l8.5 7" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M6 9.5V20h4.5v-5.5h3V20H18V9.5" strokeLinejoin="round" />
              </svg>
            </button>
            <div className="relative flex-1">
              <svg
                viewBox="0 0 24 24"
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                aria-hidden
              >
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.6-3.6" strokeLinecap="round" />
              </svg>
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  view === "protocol"
                    ? "Search coding & routing rules, eg DNA, MAPPA, DEXA…"
                    : "Search clinical letters, document categories and protocols…"
                }
                aria-label="Search clinical letters, document categories and protocols"
                aria-keyshortcuts="/"
                onKeyDown={(e) => {
                  if (e.key !== "Escape") return;
                  if (query) setQuery("");
                  else e.currentTarget.blur();
                }}
                className="peer w-full border border-rule bg-sheet py-3 pl-10 pr-10 text-[14.5px] leading-none text-ink placeholder:text-ink-soft/90 focus:border-nhs focus:outline-none [&::-webkit-search-cancel-button]:appearance-none"
              />
              {!hasQuery && (
                <kbd
                  aria-hidden
                  title="Press / to search"
                  className="pointer-events-none absolute right-3 top-1/2 hidden h-6 min-w-6 -translate-y-1/2 items-center justify-center border border-rule-strong bg-paper px-1.5 font-mono text-[12px] text-ink-soft peer-focus:opacity-0 lg:flex"
                >
                  /
                </kbd>
              )}
              {hasQuery && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft transition hover:text-alarm"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4">
                    <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                  </svg>
                </button>
              )}
            </div>
            <UpdatesBell open={updatesOpen} onOpenChange={toggleUpdates} unseen={unseen} seen={seenAtOpen} />
            </div>

            <p className="caption shrink-0 text-ink-soft sm:text-right">
              {view === "protocol" ? (
                <>
                  <span className="tabular text-ink">{String(ruleResults.length).padStart(2, "0")}</span>
                  {" of "}
                  <span className="tabular">{String(allRules.length).padStart(2, "0")}</span>
                  <br className="hidden sm:block" />
                  {" "}coding &amp; routing rules
                </>
              ) : (
                <>
                  <span className="tabular text-ink">{String(results.length).padStart(2, "0")}</span>
                  {" of "}
                  <span className="tabular">{String(categories.length).padStart(2, "0")}</span>
                  <br className="hidden sm:block" />
                  {" "}document categories
                  {hasQuery && ruleResults.length > 0 && (
                    <>
                      <br className="hidden sm:block" />
                      {" · "}
                      <a
                        href="#rule-results"
                        className="tabular text-nhs-dark underline decoration-rule-strong underline-offset-2 hover:decoration-nhs"
                      >
                        {String(ruleResults.length).padStart(2, "0")} coding rules
                      </a>
                    </>
                  )}
                </>
              )}
            </p>
          </div>
        </div>

        {view === "dashboard" ? (
        <>
        {/* ================ SAFETY LINE (one line, no search) ================ */}
        {!hasQuery && (
          <button
            type="button"
            onClick={() => goTo("protocol")}
            className="group flex w-full items-center gap-2.5 border-b border-rule bg-[#fdf5f4] px-3 py-2 text-left sm:px-4"
          >
            <span aria-hidden className="h-2 w-2 shrink-0 bg-alarm" />
            <span className="min-w-0 flex-1 truncate text-[13px] text-ink">
              <strong className="font-semibold">If in doubt, send to the Usual GP.</strong>{" "}
              <span className="text-ink-soft">
                Safeguarding, new cancer, suicidal thoughts and {alwaysUsualGp.length - 3} more always go to the GP.
              </span>
            </span>
            <span className="caption shrink-0 text-alarm transition group-hover:translate-x-0.5">See list →</span>
          </button>
        )}

        {/* ========================= DOCKET LIST ======================== */}
        <section aria-label="Document categories">
          <div className="hidden gap-3.5 border-b border-rule px-3 py-2 sm:px-4 xl:flex">
            <span className="caption w-[82px] shrink-0 text-ink-soft">Example</span>
            <span className="caption flex-1 text-ink-soft">
              Document type · identification summary
            </span>
            <span className="caption w-4 shrink-0 text-transparent" aria-hidden>
              —
            </span>
          </div>

          {results.length > 0 ? (
            <div className="grid grid-cols-1 xl:grid-cols-2">
              {results.map((c, i) => (
                <Docket
                  key={c.id}
                  cat={c}
                  index={i}
                  onOpen={openCategory}
                />
              ))}
            </div>
          ) : ruleResults.length > 0 ? (
            <p className="px-4 py-5 text-[14px] text-ink-soft sm:px-6">
              No document category matches <span className="font-mono text-ink">“{query}”</span>, but{" "}
              <a href="#rule-results" className="font-semibold text-nhs-dark underline underline-offset-2">
                {ruleResults.length} coding &amp; routing {ruleResults.length === 1 ? "rule does" : "rules do"}
              </a>{" "}
              (below).
            </p>
          ) : (
            <div className="px-4 py-14 text-center sm:px-6">
              <p className="caption text-kraft-deep">No matches in the in-tray</p>
              <p className="mx-auto mt-2 max-w-[46ch] text-[15px] leading-relaxed text-ink-soft">
                Nothing matches <span className="font-mono text-ink">“{query}”</span>. Try a
                specialty, a hospital, a document type or a protocol term.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                {["discharge", "DNA", "MAPPA", "DEXA", "pharmacy"].map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setQuery(k)}
                    className="caption border border-rule bg-sheet px-2.5 py-1.5 text-nhs-dark transition hover:border-nhs"
                  >
                    {k}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setQuery("")}
                className="caption mt-5 border border-ink bg-ink px-4 py-2 text-paper transition hover:border-nhs-dark hover:bg-nhs-dark"
              >
                Clear search
              </button>
            </div>
          )}
        </section>

        {hasQuery && <RuleResults rules={ruleResults} linkedTo={linkedTo} onOpenCategory={openCategory} />}
        </>
        ) : (
          /* ===================== PROTOCOL REFERENCE ===================== */
          <>
            {!hasQuery && <AlwaysUsualGp />}
            {!hasQuery && <WorkflowNotes />}
            <ActionsAZ rules={ruleResults} linkedTo={linkedTo} onOpenCategory={openCategory} query={query} />
          </>
        )}

        {/* ============================ FOOTER ========================== */}
        <footer className="border-t border-rule-strong bg-white px-4 pb-24 pt-5 sm:px-6 lg:px-10">
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
            <div className="flex items-center gap-4">
              <Logo className="h-10 w-auto" />
              <p className="border-l border-rule pl-4 text-[13px] leading-snug text-ink-soft">
                <span className="font-semibold text-ink">Clinical Coding Knowledge Hub</span>
                <br />
                Follows the practice Filing Protocol and Correspondence Filtering Protocol
                (updated November 2026). For anything not covered here, refer to the practice Scanning
                Protocol.
              </p>
            </div>
            <p className="caption text-right leading-[1.8] text-ink-soft">
              Internal use only · v0.4
              <br />
              {lastUpdated ? `Last updated ${formatUpdateDate(lastUpdated)}` : ""}
            </p>
          </div>
        </footer>
      </main>

      {openCat && <Drawer cat={openCat} onClose={() => setOpenCat(null)} />}
      {bpOpen && <BpCalculator onClose={closeBp} />}
      <ChatBot
        hidden={!!openCat || bpOpen || updatesOpen}
        onOpenCategory={openCategory}
        onShowRule={showRule}
        onOpenBp={() => goTo("bp-calculator")}
        onOpenUpdates={() => toggleUpdates(true)}
        onOpenAlways={showAlways}
      />
    </div>
  );
}
