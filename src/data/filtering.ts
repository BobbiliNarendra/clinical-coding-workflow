/**
 * ---------------------------------------------------------------------------
 * CORRESPONDENCE FILTERING PROTOCOL — coding & routing rules
 * ---------------------------------------------------------------------------
 * Source: practice "Correspondence Filtering Protocol" (protocol.pdf),
 * updated November 2026. The Filing Protocol (categories.ts) says WHERE a
 * document is filed; this file says WHAT to code and WHO it goes to.
 *
 * TO ADD A RULE
 *   Add an object to `actionRules` with a unique `id`. Each row is one
 *   "if this → do this" line. Link it to a filing category by adding the id
 *   to that category's `actionRefs` in categories.ts.
 * ---------------------------------------------------------------------------
 */

export interface ActionRow {
  /** The situation, as written in the protocol. "" when the rule has one row. */
  when: string;
  /** What the workflow team does. */
  action: string;
}

export interface ActionRule {
  id: string;
  title: string;
  /** Extra guidance printed above the rows. */
  notes?: string[];
  rows: ActionRow[];
  /** Optional reference table (eg BP thresholds). */
  table?: { caption: string; head: string[]; rows: string[][] };
  /** Search-only synonyms. */
  keywords?: string[];
}

/* ------------------------------ general rules ------------------------------ */

export const PROTOCOL_UPDATED = "November 2026";

export const principles: string[] = [
  "Every document is reviewed by the Workflow team and clinical codes are added. Highlight the coded conditions in yellow.",
  "Add codes by editing the EMIS consultation the document is saved in.",
  "If coding documents date back more than 2 weeks, flag it to the Lead GP (currently Dr Ferriman) or the management team.",
  "Never use the generic “diagnosis” code without prior GP review. If unsure of a code, send to the named GP with a comment that the Workflow team could not find an appropriate code.",
  "Read every letter carefully and decide on the action needed.",
];

/** Documents which must ALWAYS be workflowed to the Usual GP. */
export const alwaysUsualGp: string[] = [
  "Any uncertainty at all about whether or where to route a document",
  "Anything that could relate to a safeguarding issue for a child or vulnerable adult",
  "All new cancer diagnoses",
  "All child protection letters",
  "Any letter from or about a patient having suicidal thoughts (unless seen since the letter and action has already occurred)",
  "A&E sheets for a child who attended A&E more than once in the past 3 months, or attended more than one A&E department",
  "Any results not obviously normal (if in doubt, forward to Usual GP)",
  "DNA for vulnerable patients or children",
  "Letters or discharge communications asking for medication changes or checks, or showing new repeat medication has been issued",
];

export const routing: string[] = [
  "Documents needing a doctor go to the patient's Usual GP. If urgent and the Usual GP is not in that day, send to their “buddy” or the duty doctor.",
  "Routine prescription requests are not urgent: send to the Usual GP unless they are on annual leave.",
  "Section 47 requests are sent as urgent. Other child protection reports go to the Usual GP unless urgent action is needed.",
  "Doctors may highlight terms or values in RED that they want coded and send them to the Scanning Inbox.",
  "Results to code from letters include HbA1c from diabetes team letters and normal blood pressure readings.",
];

export const themes: ActionRule[] = [
  {
    id: "duplicates",
    title: "Duplicate letter / discharge summary / report",
    rows: [{ when: "Ensure there are no subtle changes", action: "Delete the duplicate from the record" }],
    keywords: ["duplicate", "copy"],
  },
  {
    id: "outpatient-clinic-letter",
    title: "Outpatient clinic letter",
    rows: [{ when: "Code any new diagnosis", action: "Send to Usual GP" }],
  },
  {
    id: "appointment-confirmation",
    title: "Confirmation of an appointment",
    rows: [{ when: "eg CAMHS, iTalk, with no information for GP", action: "File – no code" }],
    keywords: ["CAMHS", "iTalk", "appointment"],
  },
  {
    id: "prescription-requests",
    title: "Prescription requests",
    rows: [
      { when: "Already actioned by another GP", action: "File" },
      { when: "Not yet actioned", action: "Send to Usual GP" },
    ],
    keywords: ["prescription", "repeat", "medication request"],
  },
];

/* ------------------------- specific example actions ------------------------ */

const DISCHARGE_ALL = "Code, and send to the Pharmacist if there are medication changes, otherwise to the Usual GP";

export const actionRules: ActionRule[] = [
  {
    id: "ooh-111",
    title: "111 / Out of Hours reports / Ambulance",
    rows: [
      { when: "No action required by GP, including “patient advised to contact own GP”", action: "File" },
      { when: "Died", action: "Usual GP" },
      { when: "Failed encounter", action: "File – no code" },
    ],
    keywords: ["111", "OOH", "out of hours", "ambulance", "paramedic"],
  },
  {
    id: "ae-reports",
    title: "A&E reports (including Lymington MIU/UTC)",
    rows: [
      { when: "Child who attended more than once in the previous 3 months, or attended more than one A&E department (different hospitals)", action: "Usual GP" },
      { when: "Diagnosis given for significant A&E attendance", action: "Code diagnosis and send to Usual GP" },
      { when: "Action required by GP", action: "Code diagnosis and send to Usual GP" },
      { when: "Any safeguarding concerns, eg vulnerable patient, self-harm", action: "Code diagnosis and send to Usual GP" },
      { when: "No action needed from GP for minor illness/injury", action: "Code diagnosis and file" },
    ],
    keywords: ["ED", "A&E", "emergency", "MIU", "UTC", "minor injuries", "Lymington"],
  },
  {
    id: "aaa-screening",
    title: "Abdominal Aortic Aneurysm screening",
    rows: [
      { when: "Within normal limits", action: "Code eg “NHS abdominal aortic aneurysm screening programme initial screening, normal result”" },
      { when: "Declined to participate / DNA", action: "Code eg “NHS abdominal aortic aneurysm screening programme initial screening incomplete, did not attend”" },
      { when: "Enlarged or other clinical detail", action: "Code eg “NHS abdominal aortic aneurysm screening programme initial screening shows abdominal aortic aneurysm, placed on surveillance programme” AND send to Usual GP" },
    ],
    keywords: ["AAA", "aneurysm", "screening"],
  },
  {
    id: "audiology",
    title: "Audiology – adult or child hearing assessment letter",
    rows: [
      { when: "Confirmation that hearing aid fitted and no clinical action indicated", action: "Code “Uses hearing aid” and file" },
      { when: "Normal", action: "File" },
      { when: "Action required by GP", action: "Usual GP" },
    ],
    keywords: ["hearing", "hearing aid", "audiology"],
  },
  {
    id: "bcc",
    title: "Basal Cell Carcinoma letters",
    rows: [{ when: "Shows excision and no follow-up indicated", action: "Code as BCC (with site) and excision code, and file" }],
    keywords: ["BCC", "skin cancer", "dermatology", "excision"],
  },
  {
    id: "blood-pressure",
    title: "Blood pressure (24hr and 7-day home BP readings)",
    notes: [
      "Code the average BP reading. Ignore the first day for 7-day readings. If several readings were taken at the same time, use the lowest.",
      "Use “Home BP reading” for home readings and “O/E BP reading” for readings taken in practice (FOTS).",
    ],
    table: {
      caption: "Normal BP range",
      head: ["", "Over 80 yrs", "Under 80 yrs"],
      rows: [
        ["Home reading", "145/85", "135/85"],
        ["Clinical reading", "150/90", "140/90"],
      ],
    },
    rows: [
      { when: "Normal BP", action: "Send patient text “BP Readings Received – Good”. If no mobile number, just file" },
      { when: "Abnormal BP", action: "Send to Pharmacist" },
    ],
    keywords: ["BP", "BPS", "blood pressure", "24hr BP", "ambulatory", "home BP", "hypertension", "FOTS"],
  },
  {
    id: "bowel-screening",
    title: "Bowel cancer screening letters",
    notes: ["Send to IT manager."],
    rows: [
      { when: "Letter to patient with standard information", action: "File" },
      { when: "Abnormality", action: "Send to Usual GP" },
    ],
    keywords: ["bowel screening", "FIT", "BCSP"],
  },
  {
    id: "cancer-oncology",
    title: "Cancer / Oncology letters",
    rows: [
      { when: "All letters", action: "Usual GP" },
      { when: "Report on chemotherapy with no new information, eg SCR post-treatment pathway", action: "File" },
    ],
    keywords: ["cancer", "oncology", "chemotherapy", "SCR"],
  },
  {
    id: "cardiac-rehab",
    title: "Cardiac rehab",
    rows: [{ when: "Declined cardiac rehab", action: "File and code" }],
  },
  {
    id: "child-protection",
    title: "Child Protection – Case Conference / Health Care Plan",
    rows: [{ when: "All letters (Section 47 requests are urgent)", action: "Usual GP" }],
    keywords: ["safeguarding", "section 47", "case conference"],
  },
  {
    id: "childrens-continence",
    title: "Children's Continence Services",
    rows: [{ when: "New or change in medication", action: "Send to Usual GP and code new diagnosis" }],
  },
  {
    id: "coroner",
    title: "Coroner's report / Post Mortem examination reports",
    rows: [{ when: "All reports", action: "Do not scan to patient notes. Paper copy to Usual GP" }],
    keywords: ["coroner", "post mortem", "death"],
  },
  {
    id: "colposcopy",
    title: "Colposcopy letters",
    rows: [
      { when: "Unless diagnosis of cancer", action: "Send to IT manager, who codes what has been done and checks the smear recall is changed as per the letter" },
    ],
    keywords: ["colposcopy", "smear", "cervical"],
  },
  {
    id: "consent-forms",
    title: "Consent forms",
    rows: [
      { when: "Internal consent forms", action: "File" },
      { when: "External, eg research", action: "Send to Usual GP" },
    ],
  },
  {
    id: "diabetic-clinic",
    title: "Diabetic clinic",
    rows: [{ when: "Code HbA1c", action: "Send to Usual GP" }],
    keywords: ["HbA1c", "diabetes"],
  },
  {
    id: "diabetic-retinal",
    title: "Diabetic retinal screening",
    rows: [
      { when: "Normal and no action/follow-up request (R0 “no retinopathy”)", action: "File" },
      { when: "Any grade R1, R2, R3", action: "File" },
      { when: "Requesting clinical action", action: "Usual GP" },
      { when: "DNA letter", action: "To Nurse Admin to chase" },
    ],
    keywords: ["retinopathy", "DRS", "eye screening"],
  },
  {
    id: "diabetes-education",
    title: "Diabetes Structured Education Programme",
    rows: [
      { when: "Attended", action: "Code and file – “Attended diabetes structured education programme”" },
      { when: "DNA programme", action: "Code and file – “Did not attend structured education programme”" },
      { when: "Programme declined", action: "Code and file – “Diabetes structured education programme declined”" },
    ],
    keywords: ["DESMOND", "education", "diabetes"],
  },
  {
    id: "discharge-summaries",
    title: "Discharge summaries",
    notes: ["ALL discharge summaries: code and send to the Pharmacist if medication changes, or to the Usual GP, except the cases below."],
    rows: [
      { when: "Default", action: DISCHARGE_ALL },
      { when: "A&E and MIU", action: "See A&E reports" },
      { when: "Elective admissions for infusions, eg natalizumab, infliximab, iron, zoledronic acid", action: "File with no action (unless GP action or medication change is mentioned)" },
      { when: "Elective admissions for surgery, eg orthopaedic, dermatology, with no medication change or complications", action: "File with no action (unless GP action or medication change is mentioned)" },
    ],
    keywords: ["discharge", "inpatient", "TTO", "elective", "infusion"],
  },
  {
    id: "dna-appointments",
    title: "DNA appointments / cancelled appointments",
    rows: [
      { when: "Over 18 and gives reason for DNA or another appointment", action: "File" },
      { when: "Vulnerable patient, eg care home, frail elderly or safeguarding", action: "Send to Usual GP" },
      { when: "Over 18, not vulnerable, and DNA letter also sent to patient", action: "File" },
      { when: "Over 18 and no reason, ambiguous, or not sent to patient", action: "Send to reception to send DNA letter" },
      { when: "Under 18", action: "Send to Usual GP" },
    ],
    keywords: ["DNA", "did not attend", "cancelled", "was not brought"],
  },
  {
    id: "early-pregnancy",
    title: "Early Pregnancy Unit",
    rows: [
      { when: "Viable intrauterine pregnancy and no action for GP", action: "Code and file" },
      { when: "Abnormality or action for GP", action: "Code and send to Usual GP" },
    ],
    keywords: ["EPU", "pregnancy"],
  },
  {
    id: "ecg",
    title: "ECG",
    rows: [{ when: "All ECGs", action: "Scan and send to Requesting GP" }],
  },
  {
    id: "ehcp",
    title: "EHCP",
    rows: [{ when: "Check no action for GP – if no action", action: "Code and file" }],
    keywords: ["education health care plan", "SEND"],
  },
  {
    id: "ent-microsuction",
    title: "ENT micro-suction",
    rows: [
      { when: "ENT micro-suction clinic attendance", action: "File – no code" },
      { when: "Any other comments needing attention", action: "Forward to GP" },
    ],
    keywords: ["ENT", "ear wax", "microsuction"],
  },
  {
    id: "eye-unit",
    title: "Eye Unit / Eye Casualty / Primary Eye Care letters",
    rows: [
      { when: "New diagnosis", action: "Code and send to Usual GP" },
      { when: "Request for new/change in medication", action: "Usual GP" },
      { when: "Medical content requiring GP action", action: "Usual GP" },
      { when: "Procedure/operation only", action: "Code procedure/operation and file" },
      { when: "No new diagnosis and no change in medication", action: "File" },
    ],
    keywords: ["ophthalmology", "eye", "cataract", "glaucoma"],
  },
  {
    id: "firearms",
    title: "Firearms licensing",
    rows: [
      { when: "Confirmation from Hampshire Constabulary", action: "Code “has firearm certificate” and file" },
      { when: "New firearms request", action: "Usual GP" },
    ],
    keywords: ["shotgun", "police"],
  },
  {
    id: "heel-prick",
    title: "Heel prick screening results",
    rows: [
      { when: "Normal", action: "File" },
      { when: "Abnormal", action: "Send to Usual GP" },
    ],
    keywords: ["newborn", "blood spot", "Guthrie"],
  },
  {
    id: "internal-emails",
    title: "Internal emails",
    rows: [{ when: "Emails via secretaries about waiting list / appointments / clarifying details", action: "File if no GP action" }],
  },
  {
    id: "icu-discharge",
    title: "ICU discharge summaries",
    rows: [{ when: "GP will receive the discharge summary from the ward when discharged", action: "Code and file unless GP action" }],
    keywords: ["ITU", "intensive care"],
  },
  {
    id: "ld-questionnaires",
    title: "LD questionnaires",
    rows: [
      { when: "All questionnaires", action: "Send to Kelly Singh" },
      { when: "Completing", action: "Edit consultation → Run template → select “Learning Disability-Questions” and complete" },
    ],
    keywords: ["learning disability", "LD", "health check"],
  },
  {
    id: "lung-health-check",
    title: "Lung Health Check",
    rows: [
      { when: "DNA / declined", action: "Code eg “Lung cancer screening declined” / “Did not attend lung cancer screening”, and file" },
      { when: "No action for GP", action: "Code abnormalities eg lung nodules, coronary calcification – but do NOT code emphysema – and file" },
      { when: "Action for GP", action: "Code abnormalities and send to GP" },
    ],
    keywords: ["lung cancer screening", "TLHC", "nodules"],
  },
  {
    id: "mappa",
    title: "MAPPA correspondence",
    rows: [
      { when: "Informing that a patient is under MAPPA", action: "Add suggested codes from letter or “Subject of multi-agency public protection arrangements” and send to Usual GP" },
      { when: "Informing that a patient is no longer under MAPPA", action: "End active MAPPA codes so they move into past problems, and send to Usual GP" },
    ],
    keywords: ["MAPPA", "public protection", "police"],
  },
  {
    id: "maternity",
    title: "Maternity Department / Midwives",
    rows: [
      { when: "Booking form", action: "Ensure coded “pregnant” with LMP and EDD coded with dates. If no action for GP, file" },
      { when: "Birth discharge summary", action: "If no clinical action indicated, code birth and file" },
      { when: "Change in pregnancy status, eg bleeding / neonatal death", action: "Code and send to Usual GP" },
    ],
    keywords: ["midwife", "antenatal", "LMP", "EDD", "birth"],
  },
  {
    id: "mental-health",
    title: "Mental Health",
    rows: [
      { when: "Any letter regarding patient having suicidal thoughts", action: "Usual GP" },
      { when: "Clinic letters", action: "Usual GP" },
      { when: "DNA or “non-engagement” letters", action: "Usual GP" },
      { when: "iTalk letters", action: "If no clinical action indicated – file" },
    ],
    keywords: ["suicidal", "iTalk", "CMHT", "psychiatry"],
  },
  {
    id: "optician",
    title: "Optician letters / PECS or CUES letters",
    rows: [
      { when: "Requesting routine referral to Eye Unit", action: "Send to secretaries to generate referral using the standard referral letter" },
      { when: "Requesting urgent referral / other clinical action", action: "Usual GP" },
      { when: "PECS letters including notification of onward referrals (GOS18)", action: "Code and file unless GP action requested" },
    ],
    keywords: ["optician", "PECS", "CUES", "GOS18"],
  },
  {
    id: "outpatient-review",
    title: "Outpatient review letters from any hospital/clinic",
    rows: [{ when: "Any other outpatient clinic letters unless specified elsewhere", action: "Code and send to Usual GP" }],
    keywords: ["outpatient", "clinic letter", "OPD"],
  },
  {
    id: "pharmacy-first",
    title: "Pharmacy First",
    rows: [
      { when: "No action needed from GP for minor illness/injury", action: "Code and file" },
      { when: "Action needed from GP", action: "Send to Usual GP" },
    ],
    keywords: ["pharmacy"],
  },
  {
    id: "physio-discharge",
    title: "Physio discharge",
    rows: [
      { when: "Discharged and no further action", action: "File – no code" },
      { when: "Any other information for GP requiring action", action: "Forward to Usual GP" },
    ],
    keywords: ["physiotherapy", "MSK"],
  },
  {
    id: "psa",
    title: "PSA remote follow-up",
    rows: [
      { when: "“His latest PSA is satisfactory”", action: "File" },
      { when: "Any other outcome", action: "Forward to registered Dr" },
      { when: "Transferred to primary care monitoring", action: "Code “PSA monitoring in primary care” and send to Usual GP to add recalls" },
    ],
    keywords: ["prostate", "urology"],
  },
  {
    id: "referral-between-consultants",
    title: "Referral letter between consultants",
    rows: [{ when: "All letters", action: "Code and file unless specific GP action" }],
    keywords: ["consultant to consultant", "tertiary referral"],
  },
  {
    id: "results-dexa",
    title: "Results – DEXA scan / bone density reports",
    notes: [
      "Add procedure code. If requested by hospital consultant, code and file. If requested by GP, code and send to Usual GP.",
    ],
    table: {
      caption: "Code by T score",
      head: ["Code", "When"],
      rows: [
        ["“Osteoporosis”", "Any T score −2.5 or lower"],
        ["“Osteopenia”", "Any T score between −1.0 and −2.5"],
        ["“Bone densimetry normal”", "All T scores higher than −1.0"],
      ],
    },
    rows: [
      { when: "Requested by hospital consultant", action: "Code and file" },
      { when: "Requested by GP", action: "Code and send to Usual GP" },
    ],
    keywords: ["DEXA", "DXA", "bone density", "osteoporosis", "osteopenia", "T score"],
  },
  {
    id: "results-endoscopy",
    title: "Results – Gastroscopy / endoscopy / colonoscopy / cystoscopy / bronchoscopy / sigmoidoscopy",
    notes: ["Code the procedure, eg colonoscopy."],
    rows: [
      { when: "Requested by hospital consultant", action: "Code any diagnoses and file, unless action for GP" },
      { when: "Requested by GP", action: "Code and send to Usual GP" },
    ],
    keywords: ["OGD", "scope", "EUS"],
  },
  {
    id: "results-24hr-ecg",
    title: "Results – 24 hour ECG",
    rows: [{ when: "All results", action: "Add code “Holter extended electrocardiographic recording” and any obvious diagnosis, and send to Requesting GP" }],
    keywords: ["Holter", "24hr ECG"],
  },
  {
    id: "results-semen",
    title: "Results – Semen analysis",
    rows: [{ when: "All results", action: "Code and send to Usual GP" }],
  },
  {
    id: "results-histology",
    title: "Results – Histology reports",
    rows: [
      { when: "All results", action: "Code and send to Requesting GP" },
      { when: "Copy of result requested by hospital consultant", action: "File, unless GP action" },
    ],
    keywords: ["biopsy", "pathology"],
  },
  {
    id: "results-spirometry",
    title: "Results – Spirometry / FeNO",
    rows: [{ when: "All results", action: "Code procedure and send to Requesting GP" }],
    keywords: ["asthma", "COPD"],
  },
  {
    id: "results-imaging",
    title: "Results – X-ray / MRI / scans",
    rows: [{ when: "All results", action: "Code procedure and anything significant on the report, and forward to Usual GP" }],
    keywords: ["radiology", "CT", "ultrasound"],
  },
  {
    id: "results-echo",
    title: "Results – ECHO",
    rows: [{ when: "All results", action: "Code as “echocardiogram” (QOF code) and anything significant, and send to Requesting GP" }],
    keywords: ["echocardiogram", "QOF"],
  },
  {
    id: "results-abnormal",
    title: "Results – any results not obviously normal",
    rows: [{ when: "Not obviously normal", action: "Usual GP" }],
  },
  {
    id: "results-breast",
    title: "Results – Breast imaging (mammograms/USS)",
    rows: [
      { when: "Not a screening year cycle", action: "Edit consultation → Run template → select “Breast Screening” and tick the appropriate boxes" },
      { when: "Screening year cycle", action: "Send to IT / Kelly S for additional support coding" },
    ],
    keywords: ["mammogram", "breast screening"],
  },
  {
    id: "speech-language",
    title: "Speech and Language (children)",
    rows: [{ when: "Communication summary", action: "Code and file unless GP action" }],
    keywords: ["SALT"],
  },
  {
    id: "surgery-listing",
    title: "Surgery",
    rows: [{ when: "Confirmation of patient being listed for surgery only", action: "File" }],
    keywords: ["waiting list", "listed"],
  },
  {
    id: "weight-loss",
    title: "Weight loss injection notifications",
    rows: [
      { when: "Medication already listed on medication list (under hospital issue)", action: "File" },
      { when: "Not on the medication list", action: "Send to Usual GP" },
    ],
    keywords: ["Mounjaro", "Wegovy", "tirzepatide"],
  },
  {
    id: "vaccination-pharmacy",
    title: "Vaccination notifications from pharmacy",
    rows: [{ when: "All notifications", action: "Send to IT managers" }],
    keywords: ["flu", "covid", "vaccine"],
  },
  {
    id: "vision-certification",
    title: "Vision certifications",
    rows: [{ when: "All certificates", action: "Code and file" }],
    keywords: ["CVI", "sight impaired"],
  },
  {
    id: "two-week-wait",
    title: "2ww acknowledgement",
    rows: [{ when: "eg 2ww colorectal acknowledgement of colonoscopy being booked", action: "Code and file" }],
    keywords: ["2ww", "two week wait", "urgent suspected cancer"],
  },
];

export const ruleById: Record<string, ActionRule> = Object.fromEntries(
  [...themes, ...actionRules].map((r) => [r.id, r]),
);

export function ruleText(r: ActionRule): string {
  return [
    r.title,
    ...(r.notes ?? []),
    ...(r.keywords ?? []),
    ...r.rows.flatMap((x) => [x.when, x.action]),
    ...(r.table ? r.table.rows.flat() : []),
  ]
    .join(" ")
    .toLowerCase();
}

/** Who the action sends the document to — drives the colour of each row. */
export type Outcome = "gp" | "file" | "other";

export function outcomeOf(action: string): Outcome {
  const a = action.toLowerCase();
  if (/(usual gp|requesting gp|registered dr|to gp|send to gp)/.test(a)) return "gp";
  if (/^(file|code and file|code diagnosis and file|code procedure\/operation and file|code “|code as|code eg|add suggested)/.test(a) && !/send/.test(a))
    return "file";
  if (/(pharmacist|it manager|reception|nurse admin|secretar|kelly|it \/)/.test(a)) return "other";
  return "file";
}

/**
 * Every rule (themes + specific actions) in one A–Z list.
 * Titles starting with a number (eg "2ww") sort to the end.
 */
export const allRules: ActionRule[] = [...themes, ...actionRules].sort((a, b) => {
  const da = /^\d/.test(a.title);
  const db = /^\d/.test(b.title);
  if (da !== db) return da ? 1 : -1;
  return a.title.localeCompare(b.title, "en-GB", { sensitivity: "base" });
});
