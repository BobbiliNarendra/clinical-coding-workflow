import { useEffect, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import type { DocCategory } from "../data/categories";

/* -------------------------------------------------------------------------- */
/* SPECIMEN SHEETS                                                            */
/* Each category is drawn as a crisp placeholder letter. When the practice     */
/* supplies a real screenshot, set `previewImage` in src/data/categories.ts    */
/* and that file is rendered instead — no other change needed.                 */
/* -------------------------------------------------------------------------- */

export const ACCENT: Record<DocCategory["accent"], string> = {
  nhs: "#0079c2",
  alarm: "#da291c",
  kraft: "#717272",
  stamp: "#b07c00",
};

const SECTIONS: Record<DocCategory["specimen"], string[]> = {
  ed: ["ATTENDANCE", "ASSESSMENT & TREATMENT", "DISCHARGE ADVICE"],
  discharge: ["ADMISSION DETAILS", "DIAGNOSIS & PROCEDURES", "MEDICATION ON DISCHARGE", "FOLLOW-UP PLAN"],
  clinic: ["CLINIC DETAILS", "FINDINGS", "PLAN & FOLLOW-UP"],
  specialist: ["HISTORY", "EXAMINATION / INVESTIGATIONS", "RECOMMENDATIONS"],
  report: ["REQUEST DETAILS", "FINDINGS", "CONCLUSION"],
  referral: ["REFERRAL DETAILS", "REASON FOR REFERRAL", "TRIAGE OUTCOME"],
  generic: ["DOCUMENT DETAILS", "CONTENT", "ACTION REQUIRED"],
};

const LINE_SETS: number[][] = [
  [1, 0.97, 0.99, 0.92, 1, 0.74],
  [1, 0.94, 1, 0.88, 0.96, 0.61],
  [0.98, 1, 0.9, 0.97, 0.83],
  [1, 0.96, 0.99, 0.7, 0.94, 0.99, 0.58],
];

function BarSet({
  x,
  y,
  width,
  set = 0,
  gap = 7,
  color = "#c8d0d6",
  height = 3,
  lines,
}: {
  x: number;
  y: number;
  width: number;
  set?: number;
  gap?: number;
  color?: string;
  height?: number;
  lines?: number;
}) {
  const all = LINE_SETS[set % LINE_SETS.length];
  const widths = lines ? all.slice(0, lines) : all;
  return (
    <g>
      {widths.map((f, i) => (
        <rect
          key={i}
          x={x}
          y={y + i * gap}
          width={Math.max(18, width * f)}
          height={height}
          rx={height / 2}
          fill={color}
        />
      ))}
    </g>
  );
}

export function SpecimenSheet({ cat, className = "" }: { cat: DocCategory; className?: string }) {
  const accent = ACCENT[cat.accent];
  const header = cat.source.split("·")[0].trim().toUpperCase();
  const sections = SECTIONS[cat.specimen];

  if (cat.previewImage) {
    return (
      <img
        src={cat.previewImage}
        alt={`Example ${cat.title} — placeholder for a practice-supplied screenshot`}
        className={`block bg-white object-contain ${className}`}
        onError={(e) => {
          // fall back to the drawn sheet if the file is missing
          (e.currentTarget as HTMLImageElement).style.display = "none";
        }}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 260 368"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={`Drawn placeholder specimen of ${cat.title}`}
      className={`block ${className}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="260" height="368" fill="#ffffff" />
      <rect x="0.5" y="0.5" width="259" height="367" fill="none" stroke="#dde4ea" />

      {/* letterhead */}
      <rect x="0" y="0" width="260" height="7" fill={accent} />
      <rect x="16" y="20" width="17" height="17" fill={accent} />
      <rect x="20" y="24" width="9" height="9" fill="#ffffff" opacity="0.85" />
      <text
        x="40"
        y="27"
        fontFamily="IBM Plex Mono, monospace"
        fontSize="7"
        fontWeight="600"
        letterSpacing="0.9"
        fill="#142433"
      >
        {header.slice(0, 26)}
      </text>
      <text x="40" y="37" fontFamily="IBM Plex Mono, monospace" fontSize="5" letterSpacing="0.7" fill="#8a949c">
        NHS ORGANISATION · PLACEHOLDER
      </text>
      <text
        x="244"
        y="27"
        textAnchor="end"
        fontFamily="IBM Plex Mono, monospace"
        fontSize="5"
        letterSpacing="0.7"
        fill="#8a949c"
      >
        REF {cat.code}/0001
      </text>
      <text
        x="244"
        y="37"
        textAnchor="end"
        fontFamily="IBM Plex Mono, monospace"
        fontSize="5"
        letterSpacing="0.7"
        fill="#8a949c"
      >
        DATE 00/00/0000
      </text>
      <rect x="16" y="46" width="228" height="1" fill="#dde4ea" />

      {/* recipient block */}
      <BarSet x={160} y={56} width={84} set={3} lines={4} gap={6} height={2.5} color="#d4dbe0" />

      {/* RE: box */}
      <rect x="16" y="86" width="228" height="40" fill="#f4f7fa" stroke="#dde4ea" />
      <text x="22" y="98" fontFamily="IBM Plex Mono, monospace" fontSize="5" letterSpacing="1.2" fill="#717272">
        RE:
      </text>
      <BarSet x={40} y={93} width={196} set={0} lines={3} gap={7} height={3} color="#b8c0c7" />
      <text x="22" y="120" fontFamily="IBM Plex Mono, monospace" fontSize="4.6" letterSpacing="0.8" fill="#a3acb3">
        NHS NO. 000 000 0000 · DOB 00/00/0000
      </text>

      {/* body sections — spacing adapts so nothing runs off the sheet */}
      {sections.map((s, i) => {
        const y = 146 + (i * 150) / sections.length;
        return (
          <g key={s}>
            <text
              x="16"
              y={y}
              fontFamily="IBM Plex Mono, monospace"
              fontSize="5.4"
              fontWeight="600"
              letterSpacing="1.4"
              fill={accent}
            >
              {s}
            </text>
            <rect x="16" y={y + 5} width="228" height="1" fill="#e4e9ed" />
            <BarSet x={16} y={y + 13} width={228} set={i} lines={3} />
          </g>
        );
      })}

      {/* signature */}
      <rect x="16" y="304" width="228" height="1" fill="#dde4ea" />
      <path
        d="M18 322 c10 -12 16 6 26 -4 c8 -8 12 8 22 -2"
        fill="none"
        stroke="#5b6570"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <BarSet x={16} y={330} width={92} set={2} lines={2} gap={6} height={2.5} color="#c8d0d6" />
      <text
        x="244"
        y="334"
        textAnchor="end"
        fontFamily="IBM Plex Mono, monospace"
        fontSize="4.6"
        letterSpacing="0.8"
        fill="#a3acb3"
      >
        PAGE 1 OF 1
      </text>
      <text
        x="16"
        y="356"
        fontFamily="IBM Plex Mono, monospace"
        fontSize="4.6"
        letterSpacing="0.9"
        fill="#b3bcc3"
      >
        PLACEHOLDER SPECIMEN · REPLACE WITH TESTVALE SURGERY SCREENSHOT
      </text>
    </svg>
  );
}

/* --------------------------------- lightbox ------------------------------- */

export function SpecimenPreview({
  cat,
  className = "",
  label = "View example",
}: {
  cat: DocCategory;
  className?: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);

  /* Fixed sheet box: keeps the specimen at its true A4 ratio and scales it
     down to fit the viewport, so it is never cropped or distorted. */
  const sheetBox: CSSProperties = cat.previewImage
    ? { width: "min(100%, 760px)" }
    : { aspectRatio: "260 / 368", width: "min(100%, 430px, calc(74vh * 260 / 368))" };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title={`Open larger example of ${cat.title}`}
        className={`group relative block overflow-hidden border border-rule bg-sheet transition duration-200 hover:border-nhs focus-visible:border-nhs ${className}`}
      >
        <SpecimenSheet cat={cat} className="h-full w-full" />

        {/* Enlarge control. Deliberately a circle inset from the corner:
            a square flush to the border read as a stray box, and a 10px glyph
            with a 3px stroke collapsed into a blob. */}
        <span
          aria-hidden
          className="pointer-events-none absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full border border-white/70 bg-ink/75 text-white shadow-[0_1px_4px_rgba(20,36,51,0.55)] transition-transform duration-200 group-hover:scale-110"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-3.5 w-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M14 4h6v6M20 4l-7 7M4 14v6h6M4 20l6-6" />
          </svg>
        </span>

        <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 bg-ink/85 py-1 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
          <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="#fff" strokeWidth="2.2">
            <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" strokeLinecap="round" />
          </svg>
          <span className="caption text-white">{label}</span>
        </span>
      </button>

      {open && createPortal(
        <div
          className="veil fixed inset-0 z-50 flex items-center justify-center bg-ink/90 p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`Example ${cat.title}`}
          onClick={() => setOpen(false)}
        >
          <div
            className="drawer-in flex max-h-full w-full max-w-[880px] flex-col overflow-hidden border border-rule-strong bg-sheet shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-rule px-4 py-3 sm:px-5">
              <div className="min-w-0">
                <p className="caption text-kraft-deep">
                  {cat.code} · Example document{" "}
                  {cat.previewImage ? "(practice screenshot)" : "(drawn placeholder)"}
                </p>
                <h3 className="mt-1 truncate text-base font-semibold tracking-tight text-ink sm:text-lg">
                  {cat.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close example and return to the dashboard"
                title="Close (Esc)"
                className="caption flex shrink-0 items-center gap-1.5 border-2 border-ink bg-ink px-3 py-2 text-paper transition hover:border-nhs hover:bg-nhs"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-3.5 w-3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  aria-hidden
                >
                  <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
                </svg>
                Close
              </button>
            </div>

            {/* min-h-0 lets this pane shrink inside the capped flex column,
                so the sheet is never pushed out of the dialog */}
            <div className="thin-scroll min-h-0 flex-1 overflow-auto bg-[#e7ecf0] p-3 sm:p-5">
              <div
                className="mx-auto border border-rule-strong bg-white shadow-[0_18px_40px_-24px_rgba(20,36,51,0.7)]"
                style={sheetBox}
              >
                <SpecimenSheet
                  cat={cat}
                  className={cat.previewImage ? "block w-full" : "block h-full w-full"}
                />
              </div>
            </div>

            <p className="shrink-0 border-t border-rule px-4 py-3 text-[12px] leading-relaxed text-ink-soft sm:px-5">
              {cat.previewImage
                ? "Practice-supplied example image — shown at full size, uncropped."
                : "Placeholder specimen drawn by the hub, shown at its original A4 proportions. Save a real screenshot in src/assets/, import it with ?inline and set previewImage for this category."}
            </p>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
