import { useEffect, useRef, useState } from "react";
import type { DocCategory } from "../data/categories";
import { ACCENT, SpecimenPreview } from "./Specimen";
import { RuleCard } from "./Filtering";
import { ruleById } from "../data/filtering";

function Accordion({
  caption,
  heading,
  count,
  defaultOpen = false,
  tone = "plain",
  children,
}: {
  caption: string;
  heading: string;
  count: string;
  defaultOpen?: boolean;
  tone?: "plain" | "action" | "alarm";
  children: React.ReactNode;
}) {
  const id = `acc-${caption.replace(/\W+/g, "-").toLowerCase()}`;
  return (
    <details
      id={id}
      open={defaultOpen}
      className="group border-b border-rule last:border-b-0"
      style={
        tone === "action"
          ? { background: "#f5fafd" }
          : tone === "alarm"
            ? { background: "#fdf5f4" }
            : undefined
      }
    >
      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3.5 transition hover:bg-sheet sm:px-6 [&::-webkit-details-marker]:hidden">
        <span className="relative flex h-4 w-4 shrink-0 items-center justify-center">
          <span className="absolute h-px w-3 bg-ink-soft transition group-open:hidden" />
          <span className="absolute h-px w-3 bg-ink-soft transition group-open:hidden" />
          <span className="absolute h-px w-3 rotate-90 bg-ink-soft transition" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="caption block text-kraft-deep">{caption}</span>
          <span className="mt-0.5 block text-[15px] font-semibold tracking-tight text-ink">{heading}</span>
        </span>
        <span className="caption shrink-0 text-ink-soft">{count}</span>
      </summary>
      <div className="px-4 pb-5 pl-4 sm:px-6 sm:pl-11">{children}</div>
    </details>
  );
}



/** Copies the page address, which names this protocol (see routing in App.tsx). */
function CopyLink() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // older browsers / locked-down machines
      const t = document.createElement("textarea");
      t.value = url;
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };
  return (
    <button
      type="button"
      onClick={copy}
      title="Copy a link to this protocol"
      className={`caption flex h-9 items-center gap-1.5 border px-2.5 transition ${
        copied ? "border-nhs bg-nhs-wash text-nhs-dark" : "border-rule bg-sheet text-ink-soft hover:border-nhs hover:text-nhs"
      }`}
    >
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
        {copied ? (
          <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1" strokeLinecap="round" />
        )}
      </svg>
      <span aria-live="polite" className="sr-only sm:not-sr-only">{copied ? "Copied" : "Copy link"}</span>
    </button>
  );
}

export default function Drawer({ cat, onClose }: { cat: DocCategory; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);

  const blocks = [cat.filing.placeholder, cat.gpAction.placeholder];
  const placeholders = blocks.filter(Boolean).length;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    const prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      // hand focus back to whatever opened the record
      prevFocus?.focus();
    };
  }, [onClose]);

  return (
    <div data-print-root className="fixed inset-0 z-40 flex justify-end" role="dialog" aria-modal="true" aria-label={`${cat.code} ${cat.title}`}>
      <div data-print-hide className="veil absolute inset-0 bg-ink/55 backdrop-blur-[2px]" onClick={onClose} />

      <div data-print-panel className="drawer-in thin-scroll relative flex h-full w-full max-w-[720px] flex-col overflow-y-auto border-l border-rule-strong bg-paper shadow-[-24px_0_60px_-30px_rgba(20,36,51,0.8)]">
        {/* sticky masthead */}
        <div className="sticky top-0 z-10 border-b border-rule bg-paper/95 backdrop-blur">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <span
                className="caption px-2 py-1.5 text-white"
                style={{ background: ACCENT[cat.accent] }}
              >
                {cat.code}
              </span>
              <span className="caption hidden text-ink-soft sm:inline">
                In-Tray Hub · protocol record
              </span>
            </div>
            <div data-print-hide className="flex shrink-0 items-center gap-2">
              <CopyLink />
              <button
                type="button"
                onClick={() => window.print()}
                title="Print this protocol"
                aria-label="Print this protocol"
                className="hidden h-9 w-9 items-center justify-center border border-rule bg-sheet text-ink-soft transition hover:border-nhs hover:text-nhs sm:flex"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <path d="M7 9V3h10v6M7 17H4v-7h16v7h-3" strokeLinejoin="round" />
                  <path d="M7 14h10v7H7z" strokeLinejoin="round" />
                </svg>
              </button>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                className="caption flex items-center gap-1.5 border border-rule bg-sheet px-2.5 py-2 text-ink-soft transition hover:border-nhs hover:text-nhs"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-3.5 w-3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  aria-hidden
                >
                  <path d="M19 12H5M11 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Back to dashboard
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close and return to the dashboard"
                title="Close (Esc)"
                className="flex h-9 w-9 shrink-0 items-center justify-center border-2 border-ink bg-ink text-paper transition hover:border-nhs hover:bg-nhs"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  aria-hidden
                >
                  <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* title block */}
        <header className="border-b border-rule px-4 pb-5 pt-5 sm:px-6">
          <h2 className="text-[26px] font-bold leading-[1.12] tracking-tight text-ink sm:text-[32px]">
            {cat.title}
          </h2>
          <p className="caption mt-2 text-kraft-deep">{cat.source}</p>

          <div className="mt-4 flex gap-4">
            <SpecimenPreview
              cat={cat}
              className="h-[136px] w-[97px] shrink-0"
              label="Click to enlarge"
            />
            <div className="min-w-0">
              <p className="text-[14px] leading-relaxed text-ink-soft">{cat.summary}</p>
              <p className="caption mt-3 text-ink-soft">
                Keywords: {cat.keywords.slice(0, 5).join(" · ")}
              </p>
            </div>
          </div>
        </header>

        {/* placeholder warning */}
        {placeholders > 0 && (
          <div className="flex gap-3 border-b border-rule bg-stamp/20 px-4 py-3 sm:px-6">
            <svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0 text-kraft-deep" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 9v5M12 17.5v.5" strokeLinecap="round" />
              <path d="M10.3 3.9L2.5 18a1.6 1.6 0 001.4 2.4h16.2a1.6 1.6 0 001.4-2.4L13.7 3.9a1.6 1.6 0 00-2.8 0z" strokeLinejoin="round" />
            </svg>
            <p className="text-[12.5px] leading-relaxed text-ink">
              <strong className="font-semibold">Placeholder content.</strong> {placeholders} of 2 protocol
              blocks below are unconfirmed. Replace them with the practice's signed-off procedure and set
              <span className="font-mono text-[12px]"> placeholder: false</span> to clear this notice.
            </p>
          </div>
        )}

        {/* protocol accordions */}
        <div className="border-b border-rule">
          <Accordion caption="Field 01" heading="Filing destination" count="5 rules" defaultOpen>
            <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-sm border border-rule bg-rule sm:grid-cols-2">
              <div className="bg-sheet p-3.5">
                <dt className="caption text-kraft-deep">Template</dt>
                <dd className="mt-1 text-[13.5px] font-medium text-ink">{cat.filing.template}</dd>
              </div>
              <div className="bg-sheet p-3.5">
                <dt className="caption text-kraft-deep">Description</dt>
                <dd className="mt-1 text-[13.5px] font-medium text-ink">{cat.filing.description}</dd>
              </div>
              <div className="bg-sheet p-3.5">
                <dt className="caption text-kraft-deep">Organisation</dt>
                <dd className="mt-1 text-[13.5px] font-medium text-ink">{cat.filing.organisation}</dd>
              </div>
              <div className="bg-sheet p-3.5">
                <dt className="caption text-kraft-deep">Department</dt>
                <dd className="mt-1 text-[13.5px] font-medium text-ink">{cat.filing.department}</dd>
              </div>
              <div className="bg-sheet p-3.5 sm:col-span-2">
                <dt className="caption text-kraft-deep">Folder</dt>
                <dd className="mt-1 text-[13.5px] font-medium text-ink">{cat.filing.folder}</dd>
              </div>
            </dl>
          </Accordion>

          <Accordion
            caption="Field 02"
            heading="GP action & review"
            count={`${2 + (cat.gpAction.hideFromPatientView ? 1 : 0) + (cat.gpAction.clinicalCodes ? 1 : 0)} rules`}
            tone={cat.gpAction.hideFromPatientView ? "alarm" : "action"}
            defaultOpen
          >
            <div className="space-y-3">
              {cat.gpAction.hideFromPatientView && (
                <div className="border-l-2 border-alarm bg-white/70 px-3.5 py-3">
                  <span className="caption text-alarm">Hide from patient view</span>
                  <p className="mt-1 text-[14px] font-medium leading-relaxed text-ink">
                    Remove from the patient's online view and restrict access.
                  </p>
                </div>
              )}
              <div className="border-l-2 border-stamp bg-white/70 px-3.5 py-3">
                <span className="caption text-kraft-deep">Create Review</span>
                <p className="mt-1 text-[14px] font-medium leading-relaxed text-ink">{cat.gpAction.createReview}</p>
              </div>
              <div className="border-l-2 border-nhs bg-white/70 px-3.5 py-3">
                <span className="caption text-kraft-deep">Add Review Level</span>
                <p className="mt-1 text-[14px] font-medium leading-relaxed text-ink">{cat.gpAction.addReviewLevel}</p>
              </div>
              {cat.gpAction.clinicalCodes && (
                <div className="border-l-2 border-kraft bg-white/70 px-3.5 py-3">
                  <span className="caption text-kraft-deep">Clinical codes</span>
                  <p className="mt-1 text-[14px] font-medium leading-relaxed text-ink">{cat.gpAction.clinicalCodes}</p>
                </div>
              )}
            </div>
          </Accordion>
        </div>

        {cat.actionRefs.length > 0 && (
          <div className="border-b border-rule">
            <Accordion
              caption="Field 03 · Correspondence Filtering Protocol"
              heading="Coding & routing"
              count={`${cat.actionRefs.length} ${cat.actionRefs.length === 1 ? "rule" : "rules"}`}
              defaultOpen
            >
              <div className="space-y-5">
                {cat.actionRefs
                  .map((id) => ruleById[id])
                  .filter(Boolean)
                  .map((r) => (
                    <RuleCard key={r.id} rule={r} compact />
                  ))}
              </div>
              <p className="mt-4 border-l-[3px] border-alarm bg-[#fdf5f4] px-3 py-2 text-[12.5px] leading-relaxed text-ink">
                <strong className="font-semibold">If in any doubt</strong> about whether or where to route a document,
                send it to the patient's Usual GP.
              </p>
            </Accordion>
          </div>
        )}

        {/* workflow */}
        <section className="px-4 py-5 sm:px-6">
          <p className="caption text-kraft-deep">Step-by-step workflow</p>
          <h3 className="mt-1 text-[17px] font-semibold tracking-tight text-ink">
            Processing {cat.title.toLowerCase()}
          </h3>

          <ol className="relative mt-4 pl-1">
            <span aria-hidden className="absolute left-[15px] top-3 bottom-3 w-px bg-rule-strong" />
            {cat.workflow.map((s, i) => (
              <li key={i} className="settle relative flex gap-4 pb-5 last:pb-0" style={{ animationDelay: `${i * 60}ms` }}>
                <span
                  className="caption tabular relative z-10 flex h-[31px] w-[31px] shrink-0 items-center justify-center border-2 bg-paper"
                  style={{
                    borderColor: i === 0 ? "#da291c" : "#0079c2",
                    color: i === 0 ? "#da291c" : "#00548a",
                  }}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="min-w-0 pt-0.5">
                  <span className="block text-[14.5px] font-semibold text-ink">{s.title}</span>
                  <span className="mt-1 block text-[13.5px] leading-relaxed text-ink-soft">{s.detail}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        {/* record footer */}
        <footer className="mt-auto border-t border-rule bg-sheet px-4 py-4 sm:px-6">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
            {[
              ["Source setting", cat.source.split("·")[0].trim()],
              ["Source", cat.lastReviewed],
              ["Protocol owner", cat.owner],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="caption text-kraft-deep">{k}</dt>
                <dd className="mt-1 text-[13px] text-ink">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 border-t border-rule pt-3 font-mono text-[11.5px] leading-relaxed text-ink-soft">
            Source: src/data/categories.ts → id “{cat.id}”
          </p>
        </footer>
      </div>
    </div>
  );
}
