/**
 * ---------------------------------------------------------------------------
 * CLINICAL CODING KNOWLEDGE HUB — CONTENT SOURCE OF TRUTH
 * ---------------------------------------------------------------------------
 * Everything shown on the site (categories, protocol text, workflow steps
 * and example letter images) is read from this file only.
 *
 * Content follows the practice Filing Protocol (Filing_protocol.pdf), one
 * category per protocol heading, in the same order as the protocol.
 * Fields the protocol leaves blank are shown as "—".
 *
 * TO ADD A DOCUMENT CATEGORY
 *   1. Add a new `make({ ... })` entry to the `categories` array.
 *   2. Give it a unique `id` (url-safe) and a unique `code` (e.g. "CC-24").
 *   3. Save. The dashboard, search, drawer and specimen sheet all update.
 *   The step-by-step workflow is built from the filing and review fields.
 *   `actionRefs` links the category to coding & routing rules in
 *   src/data/filtering.ts (Correspondence Filtering Protocol).
 *
 * TO ADD A REAL CLINICAL LETTER SCREENSHOT
 *   Save it in `src/assets/`, import it here with the ?inline suffix, e.g.
 *     import edLetter from "../assets/ed-letter.jpg?inline";
 *   then set `previewImage: edLetter`
 *   When `previewImage` is null the hub draws the built-in SPECIMEN SHEET
 *   placeholder instead, so nothing is ever a broken image.
 *
 * TO MARK PROTOCOL TEXT AS UNCONFIRMED
 *   Set `placeholder: true` on the filing or gpAction block. Those blocks
 *   render with a visible placeholder notice on the site.
 * ---------------------------------------------------------------------------
 */

export interface WorkflowStep {
  title: string;
  detail: string;
}

export interface ProtocolBlock {
  /** Marks this block as unconfirmed practice content. */
  placeholder: boolean;
}

export interface FilingEntry {
  template: string;
  description: string;
  organisation: string;
  department: string;
  folder: string;
}

export interface ReviewEntry {
  createReview: string;
  addReviewLevel: string;
  /** Protocol says: remove from patient's online view and restrict access. */
  hideFromPatientView?: boolean;
  /** Any clinical codes the protocol says to add. */
  clinicalCodes?: string;
}

export interface DocCategory {
  id: string;
  code: string;
  title: string;
  source: string;
  summary: string;
  keywords: string[];
  /** Colour band used on the drawn specimen sheet + card edge. */
  accent: "nhs" | "alarm" | "kraft" | "stamp";
  /** Which drawn specimen layout to show when no screenshot is supplied. */
  specimen:
    | "ed"
    | "discharge"
    | "clinic"
    | "specialist"
    | "report"
    | "referral"
    | "generic";
  previewImage: string | null;
  filing: ProtocolBlock & FilingEntry;
  gpAction: ProtocolBlock & ReviewEntry;
  workflow: WorkflowStep[];
  /** Ids of Correspondence Filtering Protocol rules (src/data/filtering.ts). */
  actionRefs: string[];
  lastReviewed: string;
  owner: string;
}

/* ------------------------------------------------------------------------- */
/* Builder: fills shared defaults and derives the workflow from the protocol */
/* ------------------------------------------------------------------------- */

const BLANK = "—";

type Input = Omit<
  DocCategory,
  "previewImage" | "filing" | "gpAction" | "workflow" | "lastReviewed" | "owner"
> & {
  filing: Partial<FilingEntry>;
  gpAction: ReviewEntry;
  previewImage?: string | null;
};

function buildWorkflow(f: FilingEntry, r: ReviewEntry, refs: string[]): WorkflowStep[] {
  const set = (label: string, v: string) => (v === BLANK ? null : `${label}: ${v}`);
  const filingDetail = [
    set("Template", f.template),
    set("Description", f.description),
    set("Organisation", f.organisation),
    set("Department", f.department),
  ]
    .filter(Boolean)
    .join(" · ");

  const steps: WorkflowStep[] = [
    {
      title: "Identify the document",
      detail: "Confirm the document matches this category, and check the patient's NHS number, date of birth and registration.",
    },
    {
      title: "Complete the filing fields",
      detail: filingDetail || "The protocol leaves the filing fields blank for this document type.",
    },
    {
      title: "File to folder",
      detail: f.folder === BLANK ? "No folder is specified in the protocol." : `File to the folder: ${f.folder}.`,
    },
  ];

  if (r.hideFromPatientView) {
    steps.push({
      title: "Hide from patient view",
      detail: "Remove the document from the patient's online view and restrict access before doing anything else.",
    });
  }

  steps.push({ title: "Create review", detail: r.createReview });

  if (r.addReviewLevel !== BLANK) {
    steps.push({ title: "Add review level", detail: r.addReviewLevel });
  }

  if (r.clinicalCodes) {
    steps.push({ title: "Add clinical codes", detail: r.clinicalCodes });
  }

  if (refs.length) {
    steps.push({
      title: "Code and route",
      detail:
        "Apply the matching rule under Coding & routing. Highlight coded conditions in yellow. If in any doubt, send to the Usual GP.",
    });
  }

  return steps;
}

function make(input: Input): DocCategory {
  const filing: FilingEntry = {
    template: input.filing.template || BLANK,
    description: input.filing.description || BLANK,
    organisation: input.filing.organisation || BLANK,
    department: input.filing.department || BLANK,
    folder: input.filing.folder || BLANK,
  };
  const gpAction: ReviewEntry = {
    ...input.gpAction,
    addReviewLevel: input.gpAction.addReviewLevel || BLANK,
  };
  return {
    ...input,
    previewImage: input.previewImage ?? null,
    filing: { placeholder: false, ...filing },
    gpAction: { placeholder: false, ...gpAction },
    workflow: buildWorkflow(filing, gpAction, input.actionRefs),
    lastReviewed: "Filing Protocol",
    owner: "Clinical Coding Department",
  };
}

/* ------------------------------------------------------------------------- */
/* Categories — one per heading in the Filing Protocol                        */
/* ------------------------------------------------------------------------- */

export const categories: DocCategory[] = [
  make({
    id: "clinic-letters",
    actionRefs: ["outpatient-review", "outpatient-clinic-letter", "referral-between-consultants", "cancer-oncology", "eye-unit", "mental-health", "dna-appointments", "ent-microsuction", "physio-discharge", "psa"],
    code: "CC-01",
    title: "Clinic Letters",
    source: "HOSPITAL OUTPATIENT CLINICS · SGH · RSH",
    summary: "Hospital clinic correspondence from a specialty department such as Urology or ENT.",
    keywords: ["clinic letter", "outpatient", "hospital letter", "urology", "ENT", "SGH", "RSH", "specialty"],
    accent: "nhs",
    specimen: "clinic",
    filing: {
      template: "Hospital Letter",
      description: "Clinic letter",
      organisation: "Hospital eg SGH, RSH",
      department: "Department letter has come from eg Urology, ENT",
      folder: "Same as department",
    },
    gpAction: {
      createReview: "Start Review immediately after filing",
      addReviewLevel: "Select Registered GP",
    },
  }),
  make({
    id: "endoscopy",
    actionRefs: ["results-endoscopy", "two-week-wait"],
    code: "CC-02",
    title: "Colonoscopy / Gastroscopy / EUS",
    source: "HOSPITAL ENDOSCOPY · RESULTS",
    summary: "Endoscopy results: colonoscopy, gastroscopy and endoscopic ultrasound (EUS).",
    keywords: ["colonoscopy", "gastroscopy", "EUS", "endoscopy", "result", "OGD", "scope"],
    accent: "kraft",
    specimen: "report",
    filing: {
      template: "Result",
      description: "Result",
      organisation: "Hospital (that the result has come from)",
      department: "Colonoscopy / Gastroscopy / EUS",
      folder: "Result",
    },
    gpAction: {
      createReview: "Start Review immediately after filing",
      addReviewLevel: "Send to GP only if requested by one of our GPs, then send to IT for coding",
    },
  }),
  make({
    id: "bps",
    actionRefs: ["blood-pressure"],
    code: "CC-03",
    title: "BPS",
    source: "BLOOD PRESSURE READINGS · AUTO BP",
    summary: "Blood pressure readings submitted for the patient record.",
    keywords: ["BP", "BPS", "blood pressure", "auto BP", "readings", "hypertension", "result"],
    accent: "kraft",
    specimen: "report",
    filing: {
      template: "Result",
      description: "Result",
      organisation: "Leave blank",
      department: "Auto BP",
      folder: "Result",
    },
    gpAction: {
      createReview: "Start Review immediately after filing",
      addReviewLevel: "Send to Rebecca Rees if high, send to IT if OK (see board for readings)",
    },
  }),
  make({
    id: "ecg-xray-screening",
    actionRefs: ["ecg", "results-24hr-ecg", "blood-pressure", "results-imaging", "results-breast", "results-echo", "results-dexa", "results-abnormal"],
    code: "CC-04",
    title: "ECG / 24HR ECG / 24HR BP / X-rays / Breast Screening",
    source: "DIAGNOSTIC RESULTS · CARDIOLOGY · RADIOLOGY · SCREENING",
    summary: "Diagnostic results including ECGs, 24-hour ECG and BP monitoring, X-rays and breast screening.",
    keywords: ["ECG", "24HR ECG", "24HR BP", "ambulatory", "x-ray", "radiology", "breast screening", "mammogram", "result"],
    accent: "kraft",
    specimen: "report",
    filing: {
      template: "Result",
      description: "Result",
      organisation: "Leave blank",
      department: "ECG / 24HR ECG / 24HR BP / X-rays / Breast screening",
      folder: "Result",
    },
    gpAction: {
      createReview: "Start Review immediately after filing if not already signed by a GP",
      addReviewLevel: "Send to registered GP + IT Manager",
    },
  }),
  make({
    id: "emails",
    actionRefs: ["internal-emails", "coroner", "appointment-confirmation"],
    code: "CC-05",
    title: "Emails",
    source: "EMAIL · HOSPITAL · COMMUNITY OUTPATIENTS",
    summary: "Emailed correspondence such as death notifications. Hidden from the patient's view.",
    keywords: ["email", "death notification", "administration", "Anchor House", "mental health", "community outpatients"],
    accent: "stamp",
    specimen: "generic",
    filing: {
      template: "Administration",
      description: "Email / Death Notification etc",
      organisation: "Hospital or Community Outpatients (eg SGH or Anchor House etc)",
      department: "Whichever clinic has sent the email (eg Mental Health, Urology etc)",
      folder: "Same as department",
    },
    gpAction: {
      hideFromPatientView: true,
      createReview:
        "No review required (as we hide these letters from patients' view). Tick the box to remove from patients' view and click restrict access. Then go back onto the letter and create a task to the registered GP.",
      addReviewLevel: "",
    },
  }),
  make({
    id: "opd-reports",
    actionRefs: ["outpatient-review", "outpatient-clinic-letter"],
    code: "CC-06",
    title: "OPD Reports",
    source: "PRACTICE PLUS GROUP · OUTPATIENT REPORTS",
    summary: "Outpatient department reports from Practice Plus Group.",
    keywords: ["OPD", "outpatient report", "Practice Plus Group", "PPG", "ENT"],
    accent: "nhs",
    specimen: "clinic",
    filing: {
      description: "OPD Report",
      organisation: "Practice Plus Group",
      department: "Whichever department it has come from (eg ENT)",
      folder: "Same as department",
    },
    gpAction: {
      createReview: "Start Review immediately after filing",
      addReviewLevel: "Send to registered GP and Scanning",
    },
  }),
  make({
    id: "discharge-summaries",
    actionRefs: ["discharge-summaries", "icu-discharge"],
    code: "CC-07",
    title: "Inpatient Discharge Summaries / Discharge Summaries",
    source: "HOSPITAL ADMISSION · INPATIENT WARD",
    summary: "Summaries of a hospital admission. Routing depends on emergency or elective admission and medication changes.",
    keywords: ["discharge", "inpatient", "discharge summary", "admission", "emergency", "elective", "medication changes", "pharmacy", "TTO"],
    accent: "nhs",
    specimen: "discharge",
    filing: {
      description: "Inpatient Discharge Summaries",
      organisation: "Hospital (eg SGH)",
      department: "Whichever department they were admitted to (eg Urology)",
      folder: "Same as department",
    },
    gpAction: {
      createReview: "Start Review immediately after filing",
      addReviewLevel:
        "Emergency admission with no medication changes → send to registered GP. Medication changes → send to Pharmacy. Elective with no medication changes → don't send to GP (see Protocol). Then send to Scanners.",
    },
  }),
  make({
    id: "learning-disability",
    actionRefs: ["ld-questionnaires"],
    code: "CC-08",
    title: "Learning Disability Questionnaires",
    source: "LEARNING DISABILITY HEALTH CHECK",
    summary: "Learning disability health check questionnaires.",
    keywords: ["learning disability", "LD", "health check", "questionnaire", "annual review"],
    accent: "nhs",
    specimen: "generic",
    filing: {
      template: "Learning Disability Health Check",
      description: "Learning Disability Health Check",
      department: "Learning Disability Health Check",
      folder: "Learning Disability Health Check",
    },
    gpAction: {
      createReview: "Start Review immediately after filing",
      addReviewLevel: "Send to IT",
    },
  }),
  make({
    id: "child-protection",
    actionRefs: ["child-protection"],
    code: "CC-09",
    title: "Child Protection / Safeguarding",
    source: "HAMPSHIRE COUNTY COUNCIL · SAFEGUARDING",
    summary: "Safeguarding correspondence such as Section 47 or Family Plans. Must be hidden from patient view.",
    keywords: ["child protection", "safeguarding", "section 47", "family plan", "Hampshire County Council", "restrict access", "hidden"],
    accent: "alarm",
    specimen: "generic",
    filing: {
      template: "Child Protection",
      description: "Whatever the email says (eg Section 47, Family Plan)",
      organisation: "Hampshire County Council",
      department: "Child Protection",
      folder: "Child Protection",
    },
    gpAction: {
      hideFromPatientView: true,
      createReview:
        "No review required. Remove from patient's online view and restrict access. Then go back into the patient's letter, create a task and send to GP. If more than one child is registered with the same GP, only send once.",
      addReviewLevel: "",
    },
  }),
  make({
    id: "public-protection",
    actionRefs: ["mappa"],
    code: "CC-10",
    title: "Public Protection Notices",
    source: "HAMPSHIRE POLICE · MASH",
    summary: "Public protection notices from Hampshire Police. Must be hidden from patient view.",
    keywords: ["public protection", "police", "MASH", "Hampshire Police", "notice", "restrict access", "hidden", "safeguarding"],
    accent: "alarm",
    specimen: "generic",
    filing: {
      template: "Administration",
      description: "Public Protection Notice",
      organisation: "Hampshire Police",
      department: "MASH",
      folder: "Administration",
    },
    gpAction: {
      hideFromPatientView: true,
      createReview:
        "No review required. Remove from patient's online view and restrict access. Then go back into the patient's letter, create a task and send to GP.",
      addReviewLevel: "",
    },
  }),
  make({
    id: "ed-letters",
    actionRefs: ["ae-reports"],
    code: "CC-11",
    title: "ED Letters",
    source: "ACCIDENT AND EMERGENCY · HOSPITAL",
    summary: "Emergency department attendance summaries.",
    keywords: ["ED", "A&E", "emergency", "accident and emergency", "attendance", "casualty", "SGH"],
    accent: "alarm",
    specimen: "ed",
    filing: {
      description: "ED Attendance Summary",
      organisation: "Hospital (eg SGH)",
      department: "Accident and Emergency",
      folder: "Accident and Emergency",
    },
    gpAction: {
      createReview: "Start Review immediately after filing",
      addReviewLevel: "Only send to GP if GP action required. Send to Scanners for coding.",
    },
  }),
  make({
    id: "urgent-treatment",
    actionRefs: ["ae-reports"],
    code: "CC-12",
    title: "Urgent Treatment Letters",
    source: "URGENT TREATMENT CENTRE · LYMINGTON · RSH",
    summary: "Urgent Treatment Centre / minor injuries letters.",
    keywords: ["UTC", "urgent treatment", "minor injuries", "MIU", "Lymington", "RSH", "clinic letter"],
    accent: "alarm",
    specimen: "ed",
    filing: {
      description: "Clinic Letter",
      organisation: "Hospital (Lymington or RSH)",
      department: "UTC",
      folder: "Minor Injuries",
    },
    gpAction: {
      createReview: "Start Review immediately after filing",
      addReviewLevel: "Only send to GP if GP action required. Send to Scanners for coding.",
    },
  }),
  make({
    id: "nhs-111",
    actionRefs: ["ooh-111"],
    code: "CC-13",
    title: "NHS 111",
    source: "NHS 111 · HEALTHCALL SERVICES",
    summary: "NHS 111 health call reports.",
    keywords: ["111", "NHS 111", "health call", "healthcall", "out of hours", "OOH"],
    accent: "nhs",
    specimen: "generic",
    filing: {
      template: "Health Call",
      description: "Health Call",
      folder: "Healthcall Services",
    },
    gpAction: {
      createReview: "No review required (only send to GP if there is GP action required)",
      addReviewLevel: "Registered GP",
    },
  }),
  make({
    id: "ambulance-reports",
    actionRefs: ["ooh-111"],
    code: "CC-14",
    title: "Ambulance Reports",
    source: "HAMPSHIRE AMBULANCE SERVICE · NFPCT",
    summary: "Ambulance service patient reports.",
    keywords: ["ambulance", "paramedic", "Hants Ambulance Service", "SCAS", "NFPCT", "New Forest PCT"],
    accent: "alarm",
    specimen: "ed",
    filing: {
      template: "New Forest PCT",
      description: "NFPCT",
      department: "Hants Ambulance Service",
      folder: "NFPCT",
    },
    gpAction: {
      createReview: "No review required unless GP action",
      addReviewLevel: "Registered GP (only if action required)",
    },
  }),
  make({
    id: "pharmacy-consultations",
    actionRefs: ["pharmacy-first", "vaccination-pharmacy"],
    code: "CC-15",
    title: "Pharmacy Consultations",
    source: "COMMUNITY PHARMACY",
    summary: "Community pharmacy consultation records.",
    keywords: ["pharmacy", "pharmacy consultation", "pharmacy first", "AR Pharmacy", "community pharmacy", "MISC"],
    accent: "nhs",
    specimen: "clinic",
    filing: {
      description: "Pharmacy Consultation",
      organisation: "Pharmacy (eg AR Pharmacy)",
      department: "Pharmacy",
      folder: "MISC",
    },
    gpAction: {
      createReview: "Start Review immediately after filing",
      addReviewLevel: "Send to Scanners for coding",
    },
  }),
  make({
    id: "weight-loss-pharmacy",
    actionRefs: ["weight-loss"],
    code: "CC-16",
    title: "Weight Loss Pharmacy Letters",
    source: "ONLINE PHARMACY · WEIGHT MANAGEMENT",
    summary: "Letters from weight-loss pharmacies (eg MedExpress) about prescribed weight-loss medication.",
    keywords: ["weight loss", "Mounjaro", "tirzepatide", "Wegovy", "MedExpress", "pharmacy", "clinic letter"],
    accent: "nhs",
    specimen: "clinic",
    filing: {
      description: "Clinic Letter",
      organisation: "Pharmacy (eg MedExpress)",
      department: "Pharmacy",
      folder: "MISC",
    },
    gpAction: {
      createReview: "Start Review immediately after filing",
      addReviewLevel: "Send to GP if Mounjaro isn't coded on Medication. If it is coded, no need to send to anyone.",
    },
  }),
  make({
    id: "consent-forms",
    actionRefs: ["consent-forms"],
    code: "CC-17",
    title: "Consent for Steroid Injections / Minor Surgery",
    source: "IN-PRACTICE · CONSENT FORMS",
    summary: "Patient consent forms for steroid injections and minor surgery.",
    keywords: ["consent", "steroid injection", "joint injection", "minor surgery", "memo"],
    accent: "stamp",
    specimen: "generic",
    filing: {
      template: "Memo",
      description: "Consent for Steroid Injection / Minor Surgery Consent",
      folder: "Memo",
    },
    gpAction: {
      createReview: "No review required",
      addReviewLevel: "",
    },
  }),
  make({
    id: "diabetic-retinal-screening",
    actionRefs: ["diabetic-retinal"],
    code: "CC-18",
    title: "Diabetic Retinal Screening",
    source: "DIABETIC EYE SCREENING PROGRAMME",
    summary: "Retinal screening results and DNA letters. Needs a clinical code adding.",
    keywords: ["diabetic retinal screening", "diabetic eye screening", "retinopathy", "DNA", "did not attend", "diabetes", "eye"],
    accent: "kraft",
    specimen: "clinic",
    filing: {
      description: "Clinic letter / DNA letter",
      department: "Diabetic Retinal Screening",
      folder: "Diabetes",
    },
    gpAction: {
      createReview: "No review required unless action for GP",
      addReviewLevel: "Registered GP only if action",
      clinicalCodes: "Code 'Seen by retinal screening', or 'Did not attend retinal screening' if DNA.",
    },
  }),
  make({
    id: "firearms-licensing",
    actionRefs: ["firearms"],
    code: "CC-19",
    title: "Firearms Licensing",
    source: "HAMPSHIRE CONSTABULARY · FIREARMS LICENSING",
    summary: "Firearms licensing correspondence from Hampshire Constabulary.",
    keywords: ["firearms", "shotgun", "licensing", "police", "Hampshire Constabulary"],
    accent: "stamp",
    specimen: "generic",
    filing: {
      template: "Hampshire Constabulary",
      description: "Hampshire Constabulary",
      department: "Firearms Licensing",
      folder: "Misc Hospital Letter",
    },
    gpAction: {
      createReview: "Start Review immediately after filing",
      addReviewLevel: "Send to registered GP only if action",
    },
  }),
  make({
    id: "pregnancy-referrals",
    actionRefs: ["maternity", "early-pregnancy"],
    code: "CC-20",
    title: "New Pregnancy Referrals",
    source: "SHIP LMS · SINGLE POINT OF ACCESS",
    summary: "New pregnancy referrals into maternity services.",
    keywords: ["pregnancy", "maternity", "antenatal", "obstetrics", "SHIP LMS", "SHIP SPA", "midwife", "referral"],
    accent: "nhs",
    specimen: "referral",
    filing: {
      template: "Administration",
      description: "New pregnancy referral",
      organisation: "SHIP LMS",
      department: "SHIP SPA",
      folder: "Obstetrics",
    },
    gpAction: {
      createReview: "Start Review immediately after filing",
      addReviewLevel: "Send to IT for coding",
    },
  }),
  make({
    id: "newborn-blood-spot",
    actionRefs: ["heel-prick"],
    code: "CC-21",
    title: "Newborn Blood Spot Screening",
    source: "HOSPITAL · NEWBORN SCREENING",
    summary: "Newborn blood spot (heel prick) screening results.",
    keywords: ["newborn", "blood spot", "heel prick", "Guthrie", "baby", "screening", "result"],
    accent: "kraft",
    specimen: "report",
    filing: {
      template: "Result",
      description: "Newborn Blood Spot Screening",
      organisation: "Hospital",
      folder: "Result",
    },
    gpAction: {
      createReview: "No review required (only send if the results have not come back normal)",
      addReviewLevel: "Registered GP if action",
    },
  }),
  make({
    id: "pds",
    actionRefs: [],
    code: "CC-22",
    title: "PDS",
    source: "IN-PRACTICE · TRAVEL VACCINATIONS",
    summary: "Patient Specific Directives for travel vaccinations and immunisations.",
    keywords: ["PDS", "PSD", "patient specific directive", "travel", "vaccination", "immunisation", "memo"],
    accent: "stamp",
    specimen: "generic",
    filing: {
      template: "Memo",
      description: "Patient Specific Directive for Travel Vaccinations / Immunisations",
    },
    gpAction: {
      createReview: "No review required",
      addReviewLevel: "",
    },
  }),
];
