# JobShield PH — Web Prototype

**JobShield PH: A Multi-Factor Risk Assessment System for Online Job and Internship Postings in the Philippines**
SADL05C System Analysis and Design · Lyceum of the Philippines University – Manila
Team: Burhan, Reqed · Casili, John Daniel · Cruz, Justin Andrei · Lalimo, Christenzien · Tahir, Asma Awelker

A front-end prototype of the system modeled in our Phase 3 deliverable. It runs entirely in the browser: no backend, no database, no external AI API.

## Quick start

> New to this? Follow **[SETUP-GUIDE.md](SETUP-GUIDE.md)** — it explains every step on Windows, from installing Node.js to troubleshooting.

```bash
npm install
npm run dev        # open http://localhost:5173
```

## Run it locally

Requirements: Node.js 18+ (tested on Node 22).

After pulling this version, run `npm install` again (it adds `tesseract.js`).

```bash
npm install
npm run dev        # http://localhost:5173
```

Other commands:

```bash
npm test               # unit tests for validation, scoring, escalation and OCR text handling (15 tests)
npm run build          # production build in dist/  (preview with: npm run preview)
npm run build:single   # ONE self-contained file: dist-single/index.html (open it directly; good for offline demos)
```

## User journey (matches the Phase 3 BPMN / activity diagrams)

Home → **Step 1: Add the job post** (Paste the words · Use a screenshot · Fill in a form) → validation (≥ 50 characters, valid email) → processing (three checks) → **Step 2: Your result** (plain-language verdict, “What we checked”, “What you should do”) → Save as PDF / Print → optional “Show the full details and scores” (base rating, escalation, evidence, phrase weights, methodology).

## “Easy Check” interface (for every age group)

- Large, high-contrast text in Atkinson Hyperlegible (a font designed for low vision), big buttons (≥ 52 px), one task per screen with a “Step 1 of 2” bar.
- Text size buttons **A / A+ / A++** in the top bar (kept in memory only; resets on reload).
- Results in plain words first (OK / Warning / Danger, each with an icon and a label, never colour alone); the technical scoring is one click away.

## Screenshot input (OCR) — an addition beyond the Phase 3 requirements

- Take a screenshot (**Win + Shift + S**, or ⌘ + Shift + 4 on a Mac) and press **Ctrl + V** anywhere on the Add-the-job-post page. You can also drag a picture in, choose a file, or take a photo on a phone.
- The words are read in the browser with **Tesseract.js** (English model). The user checks and edits the words, then the text is assessed exactly like pasted text (input mode recorded as “Screenshot or photo”).
- Privacy: the picture is never uploaded. `cacheMethod: 'none'` keeps the language data out of IndexedDB, so nothing is stored.
- **Needs internet the first time in each session:** the reader and English data (a few MB) load from the jsDelivr CDN. Offline, the page shows a message and the user can paste the words instead.
- Accuracy is best on clear screenshots; blurry or angled photos give more wrong words, which is why the review box comes first.

## Project structure

```
src/
  types/index.ts            JobPosting, DimensionResult, AssessmentReport, RiskTier, Finding …
  services/
    validation.ts           UC-08 / FR-03: 50-character rule, email check, form validation
    ocr.ts                  reads words from a screenshot (Tesseract.js, in the browser, no caching)
    preprocess.ts           TextPreprocessor: stripHtml, normalizeWhitespace, Taglish map, tokenize; postingFromText / postingFromForm
    extract.ts              best-effort extraction of email, company, title, salary from pasted text
    fraudEvaluator.ts       FraudRiskEvaluator (rule-based demo lexicon)
    privacyEvaluator.ts     PrivacyRiskEvaluator (context-aware rules + severity weights)
    consistencyEvaluator.ts ConsistencyEvaluator (free-mail, domain, chat apps, missing info, outlier pay)
    overallRisk.ts          calculateOverallRating: Base = max(F,P,C), +1 tier if ≥ 2 are Moderate/High, never above High
    safetyAdvisor.ts        generateChecklist (built from the findings that fired)
    assessmentEngine.ts     evaluatePosting → one AssessmentReport used by BOTH the dashboard and the PDF
    pdfExporter.ts          PDFExporter.generatePdf (jsPDF) → JobShield_Report_YYYYMMDD_HHMMSS.pdf
    config.ts               tiers (0–33 / 34–66 / 67–100), default weights, admin validation
    notices.ts              privacy notice, disclaimer, methodology text (shared by UI and PDF)
  components/               Layout (nav, footer), ui (gauge, badges, tooltip, notices), ResultParts, ProcessingState
  pages/                    Home, Assess, Results, How It Works / About, Admin demo
  data/samplePostings.ts    four FICTIONAL demo postings
```

## Demo samples (fictional data, “.example” domains)

| Sample | Mode | Expected outcome |
| --- | --- | --- |
| Seemingly legitimate | Paste | Fraud 0 · Privacy 0 (SSS/PhilHealth mentioned as *benefits*, not counted) · Consistency 0 → **Low** |
| Guaranteed income + upfront fee | Paste | Fraud 97 · Privacy 70 · Consistency 60 → base High → **High** |
| Asks for government IDs + e-wallet | Form | Fraud 0 · Privacy 65 · Consistency 35 → base Moderate, **escalated to High** |
| Email mismatch + Telegram | Form | Fraud 0 · Privacy 0 · Consistency 47 → **Moderate**, no escalation |

## What is real and what is demonstration logic

| Feature | Status |
| --- | --- |
| Input validation, preprocessing, Taglish standardization | Implemented |
| Privacy rules (context-aware, severity weights, capped at 100) | Implemented, rule-based |
| Consistency checks | Implemented, rule-based; salary thresholds are prototype values |
| Overall rating (max + escalation) | Implemented exactly as documented in UC-03 step 8 |
| Fraud Risk | **Demonstration:** a transparent phrase lexicon replaces the TF-IDF + weighted Logistic Regression model |
| SHAP explanations | **Not integrated:** fixed rule weights are shown and labeled as such |
| PDF export | Implemented client-side (jsPDF), with a fallback link and a Print View |
| Admin weights / tiers (UC-09) | Local demo, in memory only, no login |
| Benchmark metrics (UC-10) | Placeholder layout with clearly labeled sample values (0.00) |

## Privacy behaviour (stateless design, NFR-05 / NFR-07)

- Posting text stays in React memory only. Nothing is written to localStorage, sessionStorage, cookies, a server or the console.
- “New assessment” clears the posting text, form and report; reloading the page clears everything.
- The report keeps only short evidence excerpts needed to explain findings.
- The PDF is created only when the user clicks Export.
- Note: the page loads two Google Fonts. For a fully offline demo, the app falls back to system fonts automatically.

## Known limitations

- Fraud scoring is rule-based; it can miss new scam wording and can flag honest postings.
- Extraction from pasted text is best-effort; the Structured Form gives more reliable consistency checks.
- Domain checks compare names only; they cannot verify who owns a domain or chat account.
- Salary thresholds (₱50,000/month for entry-level, ₱150,000/month for any role) are illustrative.
- Admin changes reset on reload (no backend).
- Phase 3 document inconsistency: UC-09 validates weights as 0.0–100.0 but its error message says 1.0–100.0. The prototype uses 0–100.

Results are screening indicators, not proof. A High rating is not evidence of fraud; a Low rating does not guarantee legitimacy.
