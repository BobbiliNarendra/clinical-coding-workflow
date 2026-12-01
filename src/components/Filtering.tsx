import type { DocCategory } from "../data/categories";
import {
  alwaysUsualGp,
  outcomeOf,
  principles,
  routing,
  type ActionRule,
  type Outcome,
} from "../data/filtering";

const OUTCOME: Record<Outcome, { bar: string; label: string; text: string }> = {
  gp: { bar: "#0079c2", label: "To GP", text: "#00548a" },
  file: { bar: "#c3ced8", label: "File", text: "#545555" },
  other: { bar: "#b07c00", label: "Team", text: "#7a5600" },
};

/* --------------------------------- rule card -------------------------------- */

export function RuleCard({
  rule,
  linked = [],
  onOpenCategory,
  compact = false,
}: {
  rule: ActionRule;
  linked?: DocCategory[];
  onOpenCategory?: (c: DocCategory) => void;
  compact?: boolean;
}) {
  return (
    <article className={compact ? "" : "border-b border-rule px-3 py-4 sm:px-4 xl:border-r xl:[&:nth-child(2n)]:border-r-0"}>
      <h3 className="text-[15px] font-semibold leading-snug tracking-tight text-ink">{rule.title}</h3>

      {rule.notes?.map((n) => (
        <p key={n} className="mt-1.5 text-[13px] leading-relaxed text-ink-soft">
          {n}
        </p>
      ))}

      {rule.table && (
        <div className="mt-2.5 overflow-hidden border border-rule">
          <p className="caption border-b border-rule bg-nhs-wash px-2.5 py-1.5 text-nhs-dark">{rule.table.caption}</p>
          <table className="w-full text-left text-[12.5px]">
            <thead>
              <tr className="border-b border-rule bg-sheet">
                {rule.table.head.map((h, i) => (
                  <th key={i} scope="col" className="caption px-2.5 py-1.5 font-medium text-kraft-deep">
                    {h || <span className="sr-only">Item</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rule.table.rows.map((r, i) => (
                <tr key={i} className="border-b border-rule last:border-b-0 bg-sheet">
                  {r.map((c, j) => (
                    <td key={j} className={`px-2.5 py-1.5 ${j === 0 ? "font-medium text-ink" : "tabular font-mono text-ink"}`}>
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ul className="mt-2.5 space-y-1.5">
        {rule.rows.map((r, i) => {
          const o = OUTCOME[outcomeOf(r.action)];
          return (
            <li key={i} className="grid grid-cols-1 gap-x-3 border-l-[3px] bg-sheet px-2.5 py-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]" style={{ borderColor: o.bar }}>
              <span className="text-[12.5px] leading-snug text-ink-soft">{r.when}</span>
              <span className="mt-1 text-[13px] font-medium leading-snug text-ink sm:mt-0">
                <span className="caption mr-1.5" style={{ color: o.text }}>
                  {o.label} →
                </span>
                {r.action}
              </span>
            </li>
          );
        })}
      </ul>

      {linked.length > 0 && onOpenCategory && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span className="caption text-ink-soft">Filed as</span>
          {linked.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onOpenCategory(c)}
              className="caption border border-rule bg-sheet px-2 py-1 text-nhs-dark transition hover:border-nhs"
              title={`Open ${c.title}`}
            >
              {c.code} · {c.title.length > 28 ? c.title.slice(0, 26) + "…" : c.title}
            </button>
          ))}
        </div>
      )}
    </article>
  );
}

/* --------------------------- always to usual GP ---------------------------- */

export function AlwaysUsualGp() {
  return (
    <section id="always" aria-labelledby="always-heading" className="border-b border-rule-strong bg-[#fdf5f4] px-3 py-5 sm:px-4">
      <p className="caption text-alarm">Check first · every letter</p>
      <h2 id="always-heading" className="mt-1 text-[20px] font-bold leading-tight tracking-tight text-ink sm:text-[22px]">
        Always send to the Usual GP
      </h2>
      <ul className="mt-3 grid gap-x-8 gap-y-2 lg:grid-cols-2">
        {alwaysUsualGp.map((t) => (
          <li key={t} className="flex gap-2.5 text-[13.5px] leading-snug text-ink">
            <span aria-hidden className="mt-[5px] h-2 w-2 shrink-0 bg-alarm" />
            {t}
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------------------- how the workflow team works ----------------------- */

export function WorkflowNotes() {
  const block = (title: string, items: string[], dot: string) => (
    <div>
      <p className="caption text-nhs-dark">{title}</p>
      <ul className="mt-2.5 space-y-2">
        {items.map((t) => (
          <li key={t} className="flex gap-2.5 text-[13.5px] leading-snug text-ink">
            <span aria-hidden className={`mt-[5px] h-2 w-2 shrink-0 ${dot}`} />
            {t}
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <details className="group border-b border-rule-strong bg-paper">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-3 py-3.5 transition hover:bg-sheet sm:px-4 [&::-webkit-details-marker]:hidden">
        <span className="relative flex h-4 w-4 shrink-0 items-center justify-center">
          <span className="absolute h-px w-3 bg-ink-soft" />
          <span className="absolute h-px w-3 rotate-90 bg-ink-soft transition group-open:rotate-0" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="caption block text-kraft-deep">Read once · reference</span>
          <span className="mt-0.5 block text-[15px] font-semibold tracking-tight text-ink">How the Workflow team works</span>
        </span>
        <span className="caption shrink-0 text-ink-soft">{principles.length + routing.length} points</span>
      </summary>
      <div className="grid gap-6 border-t border-rule px-3 py-5 sm:px-4 lg:grid-cols-2 lg:pl-11">
        {block("Coding", principles, "bg-nhs")}
        {block("Routing", routing, "bg-kraft")}
      </div>
    </details>
  );
}

/* ------------------------ rule matches during search ------------------------ */

export function RuleResults({
  rules,
  linkedTo,
  onOpenCategory,
}: {
  rules: ActionRule[];
  linkedTo: (id: string) => DocCategory[];
  onOpenCategory: (c: DocCategory) => void;
}) {
  if (!rules.length) return null;
  return (
    <section id="rule-results" aria-label="Matching coding and routing rules" className="scroll-mt-[148px] border-t border-rule-strong lg:scroll-mt-[72px]">
      <p className="caption border-b border-rule bg-[#e9eff4] px-3 py-2 text-nhs-dark sm:px-4">
        Coding &amp; routing rules · {rules.length} {rules.length === 1 ? "match" : "matches"}
      </p>
      <div className="grid grid-cols-1 xl:grid-cols-2">
        {rules.map((r) => (
          <RuleCard key={r.id} rule={r} linked={linkedTo(r.id)} onOpenCategory={onOpenCategory} />
        ))}
      </div>
    </section>
  );
}

/* ------------------------------- A–Z actions -------------------------------- */

export function ActionsAZ({
  rules,
  linkedTo,
  onOpenCategory,
  query,
}: {
  rules: ActionRule[];
  linkedTo: (id: string) => DocCategory[];
  onOpenCategory: (c: DocCategory) => void;
  query: string;
}) {
  const letterOf = (r: ActionRule) => {
    const ch = r.title.trim()[0].toUpperCase();
    return /[A-Z]/.test(ch) ? ch : "#";
  };
  const letters = Array.from(new Set(rules.map(letterOf)));

  return (
    <section id="actions" aria-labelledby="actions-heading" className="scroll-mt-[148px] lg:scroll-mt-[72px]">
      <div className="flex flex-wrap items-end justify-between gap-3 px-3 pb-3 pt-6 sm:px-4">
        <div>
          <p className="caption text-kraft-deep">What to code · who it goes to</p>
          <h2 id="actions-heading" className="mt-1 text-[24px] font-bold leading-tight tracking-tight text-ink sm:text-[28px]">
            Coding &amp; routing A–Z
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {(["gp", "file", "other"] as Outcome[]).map((k) => (
            <span key={k} className="caption flex items-center gap-1.5 text-ink-soft">
              <span aria-hidden className="h-3 w-[3px]" style={{ background: OUTCOME[k].bar }} />
              {k === "gp" ? "Send to GP" : k === "file" ? "Code / file" : "Other team"}
            </span>
          ))}
        </div>
      </div>

      {letters.length > 1 && (
        <nav aria-label="Jump to letter" className="flex flex-wrap gap-1 border-y border-rule px-3 py-2 sm:px-4">
          {letters.map((l) => (
            <a
              key={l}
              href={`#az-${l}`}
              className="caption flex h-7 min-w-7 items-center justify-center border border-rule bg-sheet px-1.5 text-nhs-dark transition hover:border-nhs"
            >
              {l}
            </a>
          ))}
        </nav>
      )}

      {rules.length === 0 ? (
        <p className="px-4 py-8 text-center text-[14px] text-ink-soft">
          No coding rule matches <span className="font-mono text-ink">“{query}”</span>. If in any doubt, send to the Usual GP.
        </p>
      ) : (
        letters.map((l) => (
          <div key={l} id={`az-${l}`} className="scroll-mt-[200px] lg:scroll-mt-[80px]">
            <p className="caption border-b border-rule bg-[#e9eff4] px-3 py-1.5 text-nhs-dark sm:px-4">{l}</p>
            <div className="grid grid-cols-1 xl:grid-cols-2">
              {rules
                .filter((r) => letterOf(r) === l)
                .map((r) => (
                  <RuleCard key={r.id} rule={r} linked={linkedTo(r.id)} onOpenCategory={onOpenCategory} />
                ))}
            </div>
          </div>
        ))
      )}
    </section>
  );
}
