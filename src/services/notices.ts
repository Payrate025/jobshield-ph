// Shared wording so the app and the PDF say exactly the same thing.

export const PRIVACY_NOTICE =
  'JobShield PH is designed around the principles of the Philippine Data Privacy Act of 2012 (RA 10173). Posting text you submit is evaluated temporarily in your browser’s memory: it is not sent to any server or third-party AI service, not saved to a database, browser storage or logs, and it is cleared when you start a new assessment or close the page. Do not paste other people’s personal information. Displaying this notice does not by itself establish legal compliance; this is an academic prototype.';

export const DISCLAIMER =
  'Risk ratings are screening indicators, not proof. A High rating is not conclusive evidence that a posting or company is fraudulent, and a Low rating does not guarantee that a posting is legitimate. Results must not be used as accusations against any person or organization. Always verify employers through independently found official channels and consult your university career office when unsure.';

export const METHODOLOGY_OVERVIEW =
  'This prototype uses deterministic, rule-based logic. Fraud Risk uses a transparent phrase lexicon with fixed weights; the TF-IDF + weighted Logistic Regression model and SHAP explanations described in the Phase 3 design are not integrated, so phrase weights are rule weights, not SHAP values. Privacy Risk sums severity weights of triggered personal-data rules (context-aware, capped at 100). Consistency Risk checks free-mail providers, company/email-domain resemblance, messaging-app contact, missing details and outlier pay against prototype thresholds. Each score maps to Low (0–33), Moderate (34–66) or High (67–100). Overall: Base = max(Fraud, Privacy, Consistency); if two or more dimensions are Moderate or High, the tier is raised one level, never above High.';

export const INPUT_MODE_LABEL: Record<'paste' | 'form' | 'image', string> = {
  paste: 'Pasted text',
  form: 'Simple form',
  image: 'Screenshot or photo (text read on this device)',
};
