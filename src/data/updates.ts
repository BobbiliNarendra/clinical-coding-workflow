/**
 * ---------------------------------------------------------------------------
 * HUB CHANGE LOG
 * ---------------------------------------------------------------------------
 * Displayed in the "Latest updates" section at the top of the dashboard.
 *
 * TO ADD AN UPDATE
 *   1. Unshift a new object at the top of `updates` (or just append — the list
 *      is re-sorted by `date`, descending, so the newest entry always shows
 *      first regardless of where you put it).
 *   2. `date` is ISO (YYYY-MM-DD) so it sorts correctly as plain text.
 *   3. `tag` drives the small colour chip: Release · Design · Navigation ·
 *      Content · Fix. Add a new word if you need one and map its colour in
 *      src/components/Updates.tsx.
 *
 * Dates below are placeholders for the prototype — replace them as you release.
 * ---------------------------------------------------------------------------
 */

export type UpdateTag = "Release" | "Design" | "Navigation" | "Content" | "Fix";

export interface HubUpdate {
  /** ISO date, YYYY-MM-DD */
  date: string;
  tag: UpdateTag;
  title: string;
  detail: string;
}

export const updates: HubUpdate[] = [
  {
    date: "2026-12-01",
    tag: "Release",
    title: "Protocol assistant, smarter search and shareable links",
    detail:
      "Ask the protocol (bottom right) answers from the Filing and Correspondence Filtering protocols, word for word, with no AI. Search now copes with typos, plurals and any word order, and shows the best match first. Every protocol has its own link: use Copy link in the protocol header, and the browser Back button now closes the protocol instead of leaving the hub. Press / to jump to search. Printing an open protocol prints just that protocol, with every section expanded.",
  },
  {
    date: "2026-12-01",
    tag: "Navigation",
    title: "Protocol reference moved to its own screen",
    detail:
      "The dashboard is back to search and document categories, with a single \"If in doubt, send to the Usual GP\" line. Protocol reference in the menu opens the red always-to-GP list, the coding & routing A–Z (now including duplicates, outpatient letters, appointment confirmations and prescription requests), and a collapsed How the Workflow team works panel. Search still finds every rule from either screen.",
  },
  {
    date: "2026-12-01",
    tag: "Release",
    title: "Blood pressure calculator",
    detail:
      "New in the menu under Tools. Enter 7-day home readings (Day 1 is ignored), a 24hr report average, or in-practice readings. It picks the lowest reading for each time slot, averages them, checks them against the age-based limits, and tells you what to code and whether to text the patient or send to the Pharmacist.",
  },
  {
    date: "2026-12-01",
    tag: "Content",
    title: "Correspondence Filtering Protocol added",
    detail:
      "New Coding & routing A–Z covers 50+ letter types: what to code and who it goes to. Each document category now has a Coding & routing field linked to its rules. A Before you route section lists what must always go to the Usual GP, plus BP thresholds and DEXA T-score codes. Search now covers all of it.",
  },
  {
    date: "2026-12-01",
    tag: "Design",
    title: "Testvale branding, collapsible side panel and updates bell",
    detail:
      "The Testvale Surgery logo and its blue and grey colours now set the theme. The side panel can be closed and reopened, and the address has been removed from it. Updates moved to the bell beside the search box, so they no longer sit between your search and its results. The How to update this hub section was removed and the footer simplified.",
  },
  {
    date: "2026-12-01",
    tag: "Content",
    title: "Categories rebuilt from the Filing Protocol",
    detail:
      "All 22 document types in the Filing Protocol now have their own record, with the protocol's filing fields and review rules. Categories not in the protocol (Ophthalmology, Hospital Specialist Letters, Referral Letters, Other Correspondence) were removed. Safeguarding records are flagged to hide from patient view, and the workflow steps now come from each protocol entry.",
  },
  {
    date: "2026-02-21",
    tag: "Content",
    title: "Protocol layout aligned with Testvale scanning rules",
    detail:
      "Drawer simplified to show only the Filing destination and GP action & review fields. Content layout updated to display Template, Description, Organisation, Department and Folder rules as defined in the Testvale Filing Protocol.",
  },
  {
    date: "2026-02-21",
    tag: "Content",
    title: "Branded for Testvale Surgery",
    detail:
      "Practice name, Totton address and NHS primary care wording applied across the page title, header, dashboard, navigation and footer. Document categories, protocols and workflow steps are unchanged.",
  },
  {
    date: "2026-02-20",
    tag: "Design",
    title: "Latest updates section added",
    detail:
      "A change log now sits at the top of the dashboard so staff can see what changed in the hub at a glance. Entries are ordered newest first.",
  },
  {
    date: "2026-02-19",
    tag: "Fix",
    title: "Example letter preview corrected",
    detail:
      "Enlarged examples now open at their true A4 proportions — uncropped, undistorted, and scaled to fit the screen. The preview pane no longer overflows its dialog.",
  },
  {
    date: "2026-02-19",
    tag: "Fix",
    title: "Close control added to every overlay",
    detail:
      "The protocol record and the enlarged example now both show a visible ✕ Close and a Back to dashboard option, alongside Esc and backdrop-click dismissal.",
  },
  {
    date: "2026-02-18",
    tag: "Navigation",
    title: "Search moved to the top of the dashboard",
    detail:
      "The search bar now sits above the document list rather than inside the navigation rail, with a live counter showing how many document categories match.",
  },
  {
    date: "2026-02-18",
    tag: "Content",
    title: "Status indicators removed",
    detail:
      "The GP action / coding / file-only badges, the status filter chips and the status key were removed from the dashboard, the protocol record and the sidebar.",
  },
  {
    date: "2026-02-17",
    tag: "Release",
    title: "Prototype v0.1 published",
    detail:
      "Eight document categories, the protocol drawer, drawn specimen sheets and the maintenance guide — structure and visual design for review.",
  },
];

/** Always newest first, whatever order the array is written in. */
export const sortedUpdates: HubUpdate[] = [...updates].sort((a, b) =>
  b.date.localeCompare(a.date),
);

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-02-20" → "20 FEB 2026" (uppercased by the .caption style) */
export function formatUpdateDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  const month = MONTHS[Number(m) - 1] ?? m;
  return `${d} ${month} ${y}`;
}

/** ISO date of the newest entry, for the page footer. */
export const lastUpdated: string = sortedUpdates[0]?.date ?? "";
