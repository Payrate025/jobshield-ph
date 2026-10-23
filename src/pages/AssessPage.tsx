import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  ClipboardPaste,
  Eraser,
  FileText,
  ImageIcon,
  ImagePlus,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type DragEvent, type FormEvent, type ReactNode } from 'react';
import { StepBar } from '../components/Layout';
import { PrivacyNotice, Tooltip } from '../components/ui';
import { SAMPLE_POSTINGS } from '../data/samplePostings';
import { imageFromDataTransfer, isImageFile, readTextFromImage, type OcrStage } from '../services/ocr';
import { postingFromForm, postingFromText } from '../services/preprocess';
import { MIN_CHARACTERS, validateForm, validateRawText, type FormErrors } from '../services/validation';
import type { InputMode, JobPosting, PostingFormFields } from '../types';
import { href } from '../utils/router';

export const EMPTY_FIELDS: PostingFormFields = { jobTitle: '', companyName: '', contactEmail: '', salaryOffered: '', jobDescription: '' };

/** Plain-language names for the fictional demo samples. */
const SAMPLE_NAMES: Record<string, string> = {
  legit: 'A normal job post',
  'fee-scam': 'Asks for a fee',
  'id-ewallet': 'Asks for IDs and GCash',
  'mismatch-telegram': 'Telegram-only contact',
};

type OcrState =
  | { status: 'idle' }
  | { status: 'working'; stage: OcrStage; progress: number }
  | { status: 'done'; chars: number }
  | { status: 'error'; message: string };

interface Props {
  mode: InputMode;
  setMode: (m: InputMode) => void;
  text: string;
  setText: (t: string) => void;
  fields: PostingFormFields;
  setFields: (f: PostingFormFields) => void;
  processing: boolean;
  onAnalyze: (posting: JobPosting) => void;
}

export function AssessPage({ mode, setMode, text, setText, fields, setFields, processing, onAnalyze }: Props) {
  const [textError, setTextError] = useState<string | null>(null);
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [loadedSample, setLoadedSample] = useState<string | null>(null);
  const [ocr, setOcr] = useState<OcrState>({ status: 'idle' });
  const [preview, setPreview] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const ocrTextRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const runId = useRef(0);
  const charCount = text.trim().length;
  const reading = ocr.status === 'working';

  // Release the picture preview when it is replaced or the page closes (the image is never stored).
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const handleImage = useCallback(
    async (file: File) => {
      if (processing) return;
      setNotice(null);
      setTextError(null);
      setLoadedSample(null);
      setMode('image');
      if (!isImageFile(file)) {
        setOcr({ status: 'error', message: 'This file is not a picture. Please use a PNG or JPG screenshot.' });
        return;
      }
      setPreview(URL.createObjectURL(file));
      const id = ++runId.current;
      setOcr({ status: 'working', stage: 'loading', progress: 0 });
      try {
        const words = await readTextFromImage(file, (stage, progress) => {
          if (runId.current === id) setOcr({ status: 'working', stage, progress });
        });
        if (runId.current !== id) return;
        setText(words);
        setOcr({ status: 'done', chars: words.length });
        window.setTimeout(() => ocrTextRef.current?.focus(), 50);
      } catch (e) {
        if (runId.current !== id) return;
        setOcr({ status: 'error', message: e instanceof Error ? e.message : 'The picture could not be read. Please try again.' });
      }
    },
    [processing, setMode, setText],
  );

  // Ctrl + V anywhere on this page: if the clipboard holds a picture, read it.
  const latestHandle = useRef(handleImage);
  latestHandle.current = handleImage;
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const img = imageFromDataTransfer(e.clipboardData);
      if (!img) return; // normal text paste
      const target = e.target as HTMLElement | null;
      const inField = !!target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT');
      const hasText = (e.clipboardData?.getData('text/plain') ?? '').trim().length > 0;
      if (inField && hasText) return; // e.g. copied from a web page with an image: keep the words
      e.preventDefault();
      void latestHandle.current(img);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, []);

  const pasteButton = async () => {
    setNotice(null);
    try {
      if (navigator.clipboard && 'read' in navigator.clipboard) {
        const items = await navigator.clipboard.read();
        for (const item of items) {
          const type = item.types.find((t) => t.startsWith('image/'));
          if (type) {
            const blob = await item.getType(type);
            void handleImage(new File([blob], 'screenshot', { type }));
            return;
          }
        }
      }
      const t = await navigator.clipboard.readText();
      if (t.trim()) {
        setMode('paste');
        setText(t);
        setTextError(null);
        setLoadedSample(null);
        textRef.current?.focus();
      } else {
        setNotice('There is nothing to paste yet. Copy the job post first.');
      }
    } catch {
      setNotice('Your browser did not allow the Paste button. Click inside the box and press Ctrl + V instead.');
      textRef.current?.focus();
    }
  };

  const submitText = (e: FormEvent) => {
    e.preventDefault();
    if (processing || reading) return;
    const v = validateRawText(text);
    if (!v.ok) {
      setTextError(
        mode === 'image'
          ? `We need at least ${MIN_CHARACTERS} letters to check the post. Try a clearer screenshot, or type the missing words in the box.`
          : `Please paste at least ${MIN_CHARACTERS} letters so we can check it properly. You have ${charCount} so far.`,
      );
      (mode === 'image' ? ocrTextRef : textRef).current?.focus(); // keep the user's text (UC-01, 4a)
      return;
    }
    setTextError(null);
    try {
      onAnalyze(postingFromText(text, mode === 'image' ? 'image' : 'paste'));
    } catch {
      setTextError('Something went wrong while preparing the job post. Please try again.');
    }
  };

  const submitForm = (e: FormEvent) => {
    e.preventDefault();
    if (processing) return;
    const v = validateForm(fields);
    setFormErrors(v.errors);
    if (!v.ok) {
      const first = (['contactEmail', 'jobDescription'] as const).find((k) => v.errors[k]);
      if (first) document.getElementById(`f-${first}`)?.focus();
      return;
    }
    try {
      onAnalyze(postingFromForm(fields));
    } catch {
      setFormErrors({ combined: 'Something went wrong while preparing the job post. Please try again.' });
    }
  };

  const loadSample = (id: string) => {
    const s = SAMPLE_POSTINGS.find((p) => p.id === id);
    if (!s) return;
    runId.current++;
    setOcr({ status: 'idle' });
    setPreview(null);
    setLoadedSample(SAMPLE_NAMES[s.id] ?? s.label);
    setTextError(null);
    setFormErrors({});
    setNotice(null);
    if (s.mode === 'paste') {
      setMode('paste');
      setText(s.text ?? '');
    } else {
      setMode('form');
      setFields(s.fields ?? EMPTY_FIELDS);
    }
  };

  const setField = (k: keyof PostingFormFields, v: string) => {
    setFields({ ...fields, [k]: v });
    if (formErrors[k] || formErrors.combined) setFormErrors({ ...formErrors, [k]: undefined, combined: undefined });
  };

  const resetPicture = () => {
    runId.current++;
    setOcr({ status: 'idle' });
    setPreview(null);
    setText('');
    setTextError(null);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const img = imageFromDataTransfer(e.dataTransfer);
    if (img) void handleImage(img);
    else setOcr({ status: 'error', message: 'That was not a picture. Please drop a PNG or JPG screenshot.' });
  };

  const combined = Object.values(fields).map((v) => v.trim()).filter(Boolean).join(' ').length;
  const busy = processing || reading;

  const TABS = [
    { id: 'paste' as const, label: 'Paste the words', icon: ClipboardPaste },
    { id: 'image' as const, label: 'Use a screenshot', icon: ImageIcon },
    { id: 'form' as const, label: 'Fill in a form', icon: FileText },
  ];

  const submitButton = (label: string) => (
    <button type="submit" className="btn-big mt-8 bg-teal-700 text-white hover:bg-teal-600" disabled={busy}>
      {processing ? <Loader2 className="h-7 w-7 animate-spin" aria-hidden /> : null}
      {processing ? 'Checking…' : label}
      {!processing && <ArrowRight className="h-7 w-7" aria-hidden />}
    </button>
  );

  return (
    <>
      <StepBar
        step={1}
        back={
          <a href={href('home')} className="btn-plain min-h-[3rem] px-4">
            <ArrowLeft className="h-5 w-5" aria-hidden /> Back
          </a>
        }
      />

      <div className="container-narrow py-10">
        <h1 className="text-2xl font-bold leading-tight text-navy-900 sm:text-4xl">Add the job post</h1>
        <p className="mt-3 text-lg leading-relaxed text-slate-700">Choose the easiest way for you.</p>

        <div role="tablist" aria-label="How to add the job post" className="mt-7 grid gap-3 sm:grid-cols-3">
          {TABS.map((t) => {
            const on = mode === t.id;
            return (
              <button
                key={t.id}
                role="tab"
                type="button"
                id={`tab-${t.id}`}
                aria-selected={on}
                aria-controls={`panel-${t.id}`}
                onClick={() => {
                  setMode(t.id);
                  setNotice(null);
                }}
                disabled={processing}
                className={`flex min-h-[4rem] items-center gap-3 rounded-2xl px-5 text-left text-lg font-bold transition-colors ${
                  on ? 'border-4 border-teal-700 bg-teal-50 text-teal-700' : 'border-2 border-slate-400 bg-white text-navy-900 hover:bg-slate-50'
                }`}
              >
                <t.icon className="h-8 w-8 shrink-0" aria-hidden />
                {t.label}
              </button>
            );
          })}
        </div>

        {notice && (
          <p role="status" className="mt-5 flex items-start gap-3 rounded-xl bg-amber-50 px-4 py-3 text-lg text-warn-700">
            <AlertCircle className="mt-1 h-5 w-5 shrink-0" aria-hidden /> {notice}
          </p>
        )}

        {/* ---------- Paste the words ---------- */}
        {mode === 'paste' && (
          <form id="panel-paste" role="tabpanel" aria-labelledby="tab-paste" onSubmit={submitText} className="mt-8" noValidate>
            <label htmlFor="posting-text" className="field-label text-xl">
              Paste the job post here
            </label>
            <p className="-mt-1 mb-3 text-lg text-slate-700">Copy all the words from the job ad — from Facebook, a website or a text message.</p>
            <textarea
              id="posting-text"
              ref={textRef}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (textError && e.target.value.trim().length >= MIN_CHARACTERS) setTextError(null);
              }}
              rows={10}
              aria-invalid={!!textError}
              aria-describedby="posting-count posting-error"
              placeholder="Example: Hiring Data Encoder, work from home, ₱25,000 per month…"
              className={`field min-h-[16rem] resize-y text-lg leading-relaxed ${textError ? 'field-error' : ''}`}
              disabled={processing}
            />
            <p id="posting-count" className={`mt-2 text-lg ${charCount >= MIN_CHARACTERS ? 'font-bold text-ok-700' : 'text-slate-700'}`}>
              {charCount >= MIN_CHARACTERS
                ? `✓ Ready to check (${charCount.toLocaleString()} letters)`
                : `Please paste at least ${MIN_CHARACTERS} letters · ${charCount} so far`}
              {loadedSample && <span className="font-normal text-slate-700"> · Example loaded: {loadedSample}</span>}
            </p>
            {textError && <ErrorBox id="posting-error">{textError}</ErrorBox>}
            <div className="mt-5 flex flex-wrap gap-3">
              <button type="button" className="btn-ghost min-h-[3.25rem] px-5 text-lg" onClick={pasteButton} disabled={processing}>
                <ClipboardPaste className="h-6 w-6" aria-hidden /> Paste
              </button>
              <button
                type="button"
                className="btn-plain min-h-[3.25rem] px-5 text-lg"
                disabled={processing || !text}
                onClick={() => {
                  setText('');
                  setTextError(null);
                  setLoadedSample(null);
                  textRef.current?.focus();
                }}
              >
                <Eraser className="h-6 w-6" aria-hidden /> Clear
              </button>
            </div>
            <p className="mt-4 text-lg text-slate-700">
              Have a screenshot instead? Just press <kbd className="key py-0.5 text-base">Ctrl</kbd> + <kbd className="key py-0.5 text-base">V</kbd> and we will read it.
            </p>
            {submitButton('Check this job post')}
          </form>
        )}

        {/* ---------- Use a screenshot ---------- */}
        {mode === 'image' && (
          <form id="panel-image" role="tabpanel" aria-labelledby="tab-image" onSubmit={submitText} className="mt-8" noValidate>
            {!preview && !text && (
              <div
                tabIndex={0}
                aria-label="Paste or drop your screenshot here"
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                className={`rounded-3xl border-4 border-dashed px-5 py-10 text-center transition-colors ${
                  dragging ? 'border-teal-700 bg-teal-100' : 'border-teal-700 bg-teal-50/60'
                }`}
              >
                <p className="text-2xl font-bold text-navy-900">Paste your screenshot here</p>
                <div className="mt-6 flex flex-wrap justify-center gap-4">
                  <div className="w-full max-w-xs rounded-2xl border-2 border-teal-100 bg-white p-5">
                    <p className="text-lg font-bold text-teal-700">1 · Take a screenshot</p>
                    <p className="mt-3 flex flex-wrap items-center justify-center gap-2 text-lg font-bold">
                      <kbd className="key">⊞ Win</kbd>+<kbd className="key">Shift</kbd>+<kbd className="key">S</kbd>
                    </p>
                    <p className="mt-3 text-lg text-slate-700">Drag a box around the job post.</p>
                  </div>
                  <div className="w-full max-w-xs rounded-2xl border-2 border-teal-100 bg-white p-5">
                    <p className="text-lg font-bold text-teal-700">2 · Paste it here</p>
                    <p className="mt-3 flex items-center justify-center gap-2 text-lg font-bold">
                      <kbd className="key">Ctrl</kbd>+<kbd className="key">V</kbd>
                    </p>
                    <p className="mt-3 text-lg text-slate-700">We start reading it right away.</p>
                  </div>
                </div>
                <p className="mt-6 text-lg text-slate-700">On a Mac: ⌘ + Shift + 4, then ⌘ + V. Have a saved picture or using a phone?</p>
                <div className="mt-4 flex flex-wrap justify-center gap-3">
                  <button type="button" className="btn-ghost min-h-[3.25rem] px-5 text-lg lg:hidden" onClick={() => cameraRef.current?.click()}>
                    <Camera className="h-6 w-6" aria-hidden /> Take a photo
                  </button>
                  <button type="button" className="btn-ghost min-h-[3.25rem] px-5 text-lg" onClick={() => fileRef.current?.click()}>
                    <ImagePlus className="h-6 w-6" aria-hidden /> Choose a picture
                  </button>
                  <button type="button" className="btn-ghost min-h-[3.25rem] px-5 text-lg" onClick={pasteButton}>
                    <ClipboardPaste className="h-6 w-6" aria-hidden /> Paste
                  </button>
                </div>
                <p className="mt-4 text-base text-slate-700">You can also drag a picture into this box · Read on this device, never uploaded or saved</p>
              </div>
            )}

            {(preview || text || ocr.status !== 'idle') && (
              <section aria-labelledby="ocr-h" className="rounded-3xl border-2 border-slate-200 p-5 sm:p-7">
                <div className="flex flex-col gap-6 sm:flex-row">
                  {preview ? (
                    <img src={preview} alt="Your screenshot" className="max-h-80 w-full rounded-xl border-2 border-slate-200 object-contain sm:w-56" />
                  ) : (
                    <div className="flex h-40 w-full items-center justify-center rounded-xl bg-slate-100 text-lg text-slate-700 sm:w-56">
                      <ImageIcon className="mr-2 h-6 w-6" aria-hidden /> Picture
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    {reading ? (
                      <div role="status" aria-live="polite">
                        <h2 id="ocr-h" className="flex items-center gap-3 text-xl font-bold text-navy-900">
                          <Loader2 className="h-7 w-7 animate-spin text-teal-700" aria-hidden />
                          {ocr.stage === 'loading' ? 'Getting ready to read…' : 'Reading the words…'}
                        </h2>
                        <p className="mt-2 text-lg text-slate-700">
                          {ocr.stage === 'loading'
                            ? 'The first picture takes a little longer (about 10 seconds). Please wait.'
                            : 'Almost done. Please wait.'}
                        </p>
                        <div className="mt-4 h-4 rounded-full bg-slate-200">
                          <div
                            className="h-4 rounded-full bg-teal-700 transition-all"
                            style={{ width: `${Math.round((ocr.stage === 'loading' ? 0.1 + ocr.progress * 0.2 : 0.3 + ocr.progress * 0.7) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ) : (
                      <>
                        <h2 id="ocr-h" className="text-xl font-bold text-navy-900">
                          {ocr.status === 'error' ? 'We could not read this picture' : 'We read these words from your picture'}
                        </h2>
                        {ocr.status === 'error' ? (
                          <ErrorBox>{ocr.message}</ErrorBox>
                        ) : (
                          <p className="mt-1 text-lg text-slate-700">Please check them. Fix any wrong words before you continue.</p>
                        )}
                        <label htmlFor="ocr-text" className="sr-only">
                          Words found in the picture
                        </label>
                        <textarea
                          id="ocr-text"
                          ref={ocrTextRef}
                          value={text}
                          onChange={(e) => {
                            setText(e.target.value);
                            if (textError && e.target.value.trim().length >= MIN_CHARACTERS) setTextError(null);
                          }}
                          rows={8}
                          aria-invalid={!!textError}
                          placeholder="The words from your picture will appear here. You can also type them."
                          className={`field mt-4 min-h-[12rem] resize-y text-lg leading-relaxed ${textError ? 'field-error' : ''}`}
                          disabled={processing}
                        />
                        {ocr.status === 'done' && (
                          <p className={`mt-2 flex items-center gap-2 text-lg font-bold ${charCount >= MIN_CHARACTERS ? 'text-ok-700' : 'text-warn-700'}`}>
                            {charCount >= MIN_CHARACTERS ? (
                              <>
                                <CheckCircle2 className="h-5 w-5" aria-hidden /> Done reading · {charCount.toLocaleString()} letters found
                              </>
                            ) : (
                              <>
                                <AlertCircle className="h-5 w-5" aria-hidden /> Only {charCount} letters found. Try a clearer screenshot or type the rest.
                              </>
                            )}
                          </p>
                        )}
                        {textError && <ErrorBox>{textError}</ErrorBox>}
                      </>
                    )}
                    <button type="button" className="btn-plain mt-4" onClick={resetPicture} disabled={processing}>
                      <RefreshCw className="h-5 w-5" aria-hidden /> Use a different picture
                    </button>
                  </div>
                </div>
              </section>
            )}

            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleImage(f);
                e.target.value = '';
              }}
            />
            <input
              ref={cameraRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleImage(f);
                e.target.value = '';
              }}
            />
            {(preview || text) && submitButton('Check this job post')}
            <p className="mt-4 text-center text-lg text-slate-700">Tip: a clear screenshot works better than a blurry photo.</p>
          </form>
        )}

        {/* ---------- Fill in a form ---------- */}
        {mode === 'form' && (
          <form id="panel-form" role="tabpanel" aria-labelledby="tab-form" onSubmit={submitForm} className="mt-8 grid gap-5 sm:grid-cols-2" noValidate>
            <p className="text-lg text-slate-700 sm:col-span-2">
              Know the company name and email? Filling these in gives a more accurate check. Only the job description is required.
            </p>
            <Field id="jobTitle" label="Job title" value={fields.jobTitle} onChange={(v) => setField('jobTitle', v)} placeholder="e.g. Customer Support Associate" disabled={processing} />
            <Field id="companyName" label="Company name" value={fields.companyName} onChange={(v) => setField('companyName', v)} placeholder="As written in the job post" disabled={processing} />
            <Field
              id="contactEmail"
              label="Contact email"
              type="email"
              value={fields.contactEmail}
              onChange={(v) => setField('contactEmail', v)}
              placeholder="recruiter@company.com"
              error={formErrors.contactEmail}
              disabled={processing}
            />
            <Field id="salaryOffered" label="Salary offered" value={fields.salaryOffered} onChange={(v) => setField('salaryOffered', v)} placeholder="e.g. ₱20,000 per month" disabled={processing} />
            <div className="sm:col-span-2">
              <label htmlFor="f-jobDescription" className="field-label">
                Job description <span className="font-normal text-slate-700">(required)</span>
              </label>
              <textarea
                id="f-jobDescription"
                rows={7}
                value={fields.jobDescription}
                onChange={(e) => setField('jobDescription', e.target.value)}
                aria-invalid={!!formErrors.jobDescription}
                placeholder="Paste or type the duties, requirements and how to apply."
                className={`field resize-y leading-relaxed ${formErrors.jobDescription ? 'field-error' : ''}`}
                disabled={processing}
              />
              {formErrors.jobDescription && <ErrorBox>{formErrors.jobDescription}</ErrorBox>}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-lg sm:col-span-2">
              <span className={combined >= MIN_CHARACTERS ? 'font-bold text-ok-700' : 'text-slate-700'}>
                {combined >= MIN_CHARACTERS ? `✓ Ready to check (${combined} letters)` : `At least ${MIN_CHARACTERS} letters in total · ${combined} so far`}
              </span>
              <button
                type="button"
                className="btn-plain"
                disabled={processing}
                onClick={() => {
                  setFields(EMPTY_FIELDS);
                  setFormErrors({});
                  setLoadedSample(null);
                }}
              >
                <Eraser className="h-5 w-5" aria-hidden /> Clear form
              </button>
            </div>
            {loadedSample && <p className="text-lg text-slate-700 sm:col-span-2">Example loaded: {loadedSample}</p>}
            {formErrors.combined && (
              <div className="sm:col-span-2">
                <ErrorBox>{formErrors.combined}</ErrorBox>
              </div>
            )}
            <div className="sm:col-span-2">{submitButton('Check this job post')}</div>
          </form>
        )}

        <section aria-labelledby="ex-h" className="mt-12 border-t-2 border-slate-200 pt-8">
          <div className="flex items-center gap-2">
            <h2 id="ex-h" className="text-xl font-bold text-navy-900">
              No job post? Try an example
            </h2>
            <Tooltip label="These job posts are made up for the demo, with invented company names and .example web addresses. Results are not about any real company." />
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            {SAMPLE_POSTINGS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => loadSample(s.id)}
                disabled={busy}
                title={s.expectation}
                className="min-h-[3.5rem] rounded-xl border-2 border-slate-400 bg-slate-50 px-5 text-lg text-navy-900 hover:bg-white disabled:opacity-60"
              >
                {SAMPLE_NAMES[s.id] ?? s.label}
              </button>
            ))}
          </div>
        </section>

        <div className="mt-10">
          <PrivacyNotice compact />
        </div>
      </div>
    </>
  );
}

function ErrorBox({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} role="alert" className="mt-3 flex items-start gap-3 rounded-xl border-2 border-danger-700 bg-danger-50 px-4 py-3 text-lg font-bold text-danger-800">
      <AlertCircle className="mt-1 h-5 w-5 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

function Field({
  id,
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  error,
  disabled,
}: {
  id: keyof PostingFormFields;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  error?: string;
  disabled?: boolean;
}) {
  return (
    <div>
      <label htmlFor={`f-${id}`} className="field-label">
        {label} <span className="font-normal text-slate-700">(optional)</span>
      </label>
      <input
        id={`f-${id}`}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-invalid={!!error}
        aria-describedby={error ? `f-${id}-err` : undefined}
        className={`field ${error ? 'field-error' : ''}`}
        disabled={disabled}
        autoComplete="off"
      />
      {error && (
        <p id={`f-${id}-err`} className="mt-2 text-lg font-bold text-danger-800">
          {error}
        </p>
      )}
    </div>
  );
}
