import { useEffect, useRef } from "react";
import { formatUpdateDate, sortedUpdates, type UpdateTag } from "../data/updates";

const TAG_COLOUR: Record<UpdateTag, string> = {
  Release: "#00548a",
  Design: "#545555",
  Navigation: "#545555",
  Content: "#545555",
  Fix: "#c11b13",
};

const SEEN_KEY = "hub:updates-seen";

/** ISO date of the newest update the user has already opened the bell for. */
export function readSeen(): string {
  try {
    return localStorage.getItem(SEEN_KEY) ?? "";
  } catch {
    return "";
  }
}

export function markAllSeen(): string {
  const newest = sortedUpdates[0]?.date ?? "";
  try {
    localStorage.setItem(SEEN_KEY, newest);
  } catch {
    /* storage unavailable: badge simply reappears next visit */
  }
  return newest;
}

export function countUnseen(seen: string): number {
  return sortedUpdates.filter((u) => u.date > seen).length;
}

/**
 * Bell button + popover panel. The change log lives here instead of on the
 * page, so it never sits between the search box and the search results.
 */
export default function UpdatesBell({
  open,
  onOpenChange,
  unseen,
  seen,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  unseen: number;
  /** The seen-date captured before this opening, so new items stay marked. */
  seen: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onOpenChange(false);
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) onOpenChange(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [open, onOpenChange]);

  return (
    <div ref={wrapRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => onOpenChange(!open)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={unseen > 0 ? `Latest updates, ${unseen} new` : "Latest updates"}
        title="Latest updates"
        className={`relative flex h-[42px] w-[42px] items-center justify-center border transition ${
          open ? "border-nhs bg-nhs-wash text-nhs" : "border-rule bg-sheet text-ink-soft hover:border-nhs hover:text-nhs"
        }`}
      >
        <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path d="M6 16V11a6 6 0 1112 0v5l1.5 2h-15z" strokeLinejoin="round" />
          <path d="M10 20.5a2 2 0 004 0" strokeLinecap="round" />
        </svg>
        {unseen > 0 && (
          <span className="tabular absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-paper bg-alarm px-1 font-mono text-[10px] font-semibold leading-none text-white">
            {unseen > 9 ? "9+" : unseen}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Latest updates"
          className="veil thin-scroll absolute right-0 top-[calc(100%+8px)] z-40 max-h-[70vh] w-[min(420px,calc(100vw-24px))] overflow-y-auto border border-rule-strong bg-sheet shadow-[0_18px_50px_-20px_rgba(20,36,51,0.55)]"
        >
          <div className="sticky top-0 flex items-center justify-between border-b border-rule bg-sheet px-4 py-3">
            <div>
              <p className="caption text-kraft-deep">Change log · newest first</p>
              <p className="mt-0.5 text-[16px] font-bold tracking-tight text-ink">Latest updates</p>
            </div>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="Close updates"
              className="flex h-8 w-8 items-center justify-center border border-rule text-ink-soft transition hover:border-nhs hover:text-nhs"
            >
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          <ol>
            {sortedUpdates.map((u) => {
              const isNew = u.date > seen;
              return (
                <li
                  key={`${u.date}-${u.title}`}
                  className="relative border-b border-rule px-4 py-3 last:border-b-0"
                  style={isNew ? { background: "#f5fafd" } : undefined}
                >
                  {isNew && <span aria-hidden className="absolute left-0 top-0 h-full w-[3px] bg-nhs" />}
                  <p className="flex items-center gap-2">
                    <span className="caption tabular text-ink">{formatUpdateDate(u.date)}</span>
                    <span className="caption" style={{ color: TAG_COLOUR[u.tag] }}>
                      · {u.tag}
                    </span>
                    {isNew && (
                      <span className="caption ml-auto rounded-sm bg-nhs px-1.5 py-0.5 text-white">New</span>
                    )}
                  </p>
                  <p className="mt-1 text-[14px] font-semibold leading-snug tracking-tight text-ink">{u.title}</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">{u.detail}</p>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </div>
  );
}
