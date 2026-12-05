import { ArrowRight, Check, ClipboardPaste, Fingerprint, ListChecks, Lock, MailWarning, ScanText, TriangleAlert } from 'lucide-react';
import { Disclaimer } from '../components/ui';
import { href } from '../utils/router';

const STEPS = [
  { icon: ClipboardPaste, title: 'Paste the job post', text: 'Copy the words, or take a screenshot of it.' },
  { icon: ScanText, title: 'We check it for you', text: 'Three checks run on this device in about a second.' },
  { icon: ListChecks, title: 'See what to do next', text: 'A clear rating and simple safety steps.' },
];

const CHECKS = [
  { icon: TriangleAlert, title: 'Scam words and promises', text: '“guaranteed income”, “pay a processing fee”, “urgent hiring, slots are limited”.' },
  { icon: Fingerprint, title: 'Personal information requests', text: 'Government IDs, GCash, Maya or bank details, and fees asked before you are hired.' },
  { icon: MailWarning, title: 'Company and contact details', text: 'Free email like Gmail, a missing company name, chat-only contact, or pay that is too good.' },
];

/** Fictional sample shown in the hero so visitors can see what a result looks like. */
const SAMPLE = [
  { label: 'Scam words and promises', score: 91, tier: 'High' as const },
  { label: 'Requests for personal info', score: 83, tier: 'High' as const },
  { label: 'Company and contact details', score: 37, tier: 'Mod' as const },
];

function SampleResult() {
  return (
    <figure className="overflow-hidden rounded-2xl bg-white text-navy-900 shadow-[0_0_0_1px_rgba(255,255,255,.08),0_40px_80px_-30px_rgba(0,0,0,.6)]">
      <div className="flex h-9 items-center gap-1.5 border-b border-slate-200 bg-[#F3F5F9] px-3.5" aria-hidden>
        <i className="h-2.5 w-2.5 rounded-full bg-[#D3D9E3]" />
        <i className="h-2.5 w-2.5 rounded-full bg-[#D3D9E3]" />
        <i className="h-2.5 w-2.5 rounded-full bg-[#D3D9E3]" />
        <span className="ml-auto text-xs font-medium text-slate-500">Example result · fictional sample</span>
      </div>
      <div className="p-5 sm:p-6">
        <div className="flex items-center gap-3.5 rounded-xl border border-[#F1C7C1] bg-[#FEF3F2] px-4 py-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#D92D20] text-white">
            <TriangleAlert className="h-5 w-5" strokeWidth={2.2} aria-hidden />
          </span>
          <div>
            <small className="block text-xs font-semibold tracking-[0.08em] text-danger-700">HIGH RISK</small>
            <b className="text-lg tracking-tight">Be careful with this job post.</b>
          </div>
        </div>
        <div className="mt-3">
          {SAMPLE.map((r) => {
            const high = r.tier === 'High';
            return (
              <div key={r.label} className="grid grid-cols-[1fr_auto] items-center gap-3 border-b border-slate-100 py-3 text-[0.9rem] last:border-b-0 sm:grid-cols-[1fr_8rem_5.5rem]">
                <span>{r.label}</span>
                <div className="hidden h-1.5 overflow-hidden rounded bg-slate-100 sm:block">
                  <i className="block h-1.5 rounded" style={{ width: `${r.score}%`, background: high ? '#D92D20' : '#DC6803' }} />
                </div>
                <span
                  className={`rounded-md px-2 py-0.5 text-center text-xs font-semibold ${high ? 'bg-[#FEE4E2] text-danger-700' : 'bg-[#FEF0C7] text-warn-600'}`}
                >
                  {r.tier} · {r.score}
                </span>
              </div>
            );
          })}
        </div>
        <p className="mt-3 rounded-[10px] border border-slate-200 bg-[#F7F9FC] px-3.5 py-3 font-mono text-[0.8rem] leading-relaxed text-slate-600">
          …pay a <mark className="rounded bg-[#FDE4E1] px-1 text-danger-700">₱500 processing fee</mark> via GCash. Send a photo of{' '}
          <mark className="rounded bg-[#FDE4E1] px-1 text-danger-700">2 valid IDs</mark>, your SSS number…
        </p>
      </div>
    </figure>
  );
}

export function HomePage() {
  return (
    <>
      <section className="bg-navy-950 text-[#E6EBF3]">
        <div className="container-page grid items-center gap-12 py-14 lg:grid-cols-[1fr_1.05fr] lg:gap-14 lg:py-20">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-ink-line py-1 pl-1.5 pr-3 text-sm text-ink-muted">
              <b className="rounded-full bg-[#16233E] px-2 py-0.5 text-xs font-semibold text-[#7DA6FF]">New</b>
              Now reads screenshots too
            </span>
            <h1 className="mt-6 text-4xl font-semibold leading-[1.02] tracking-[-0.035em] text-white sm:text-6xl">Is this job offer safe?</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-muted sm:text-xl">
              Paste the job post or a screenshot of it, and we will tell you if it looks risky — in simple words.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href={href('analyze')} className="btn-primary min-h-[3.25rem] px-6 text-lg">
                Check a job post <ArrowRight className="h-5 w-5" strokeWidth={2.2} aria-hidden />
              </a>
              <a href={href('how')} className="btn-dark min-h-[3.25rem] px-6 text-lg font-medium">
                See how it works
              </a>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[0.95rem] text-ink-faint">
              {['Free', 'No sign-up', 'Nothing is saved'].map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <Check className="h-4 w-4" strokeWidth={2.4} aria-hidden /> {t}
                </li>
              ))}
            </ul>
          </div>
          <SampleResult />
        </div>
      </section>

      <section className="container-page py-16 sm:py-20" aria-labelledby="how-h">
        <p className="eyebrow">How it works</p>
        <h2 id="how-h" className="mt-2.5 max-w-2xl text-3xl font-semibold leading-tight tracking-[-0.03em] text-navy-900 sm:text-[2.5rem]">
          Three steps. About a second. Nothing leaves your device.
        </h2>
        <ol className="mt-10 grid gap-5 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="rounded-2xl border border-slate-200 p-6 sm:p-7">
              <p className="font-mono text-sm text-slate-400">0{i + 1}</p>
              <span className="mt-3.5 flex h-11 w-11 items-center justify-center rounded-[10px] bg-teal-50 text-teal-700">
                <s.icon className="h-[22px] w-[22px]" aria-hidden />
              </span>
              <h3 className="mt-4 text-xl font-semibold tracking-tight text-navy-900">{s.title}</h3>
              <p className="mt-1.5 text-base leading-relaxed text-slate-600">{s.text}</p>
            </li>
          ))}
        </ol>

        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-[#FAFBFD] p-7" aria-labelledby="ss-h">
            <p className="eyebrow text-slate-500">Works with screenshots</p>
            <h3 id="ss-h" className="text-2xl font-semibold tracking-tight text-navy-900">Saw it on Facebook or Messenger?</h3>
            <div className="flex flex-wrap items-center gap-2 text-slate-500" aria-label="Windows: Win plus Shift plus S, then Control plus V">
              <kbd className="key">⊞ Win</kbd>+<kbd className="key">Shift</kbd>+<kbd className="key">S</kbd>
              <span className="mx-1.5">then</span>
              <kbd className="key">Ctrl</kbd>+<kbd className="key">V</kbd>
            </div>
            <p className="text-base leading-relaxed text-slate-600">Take a screenshot, then paste it on the next page. We read the words for you.</p>
          </div>
          <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-[#FAFBFD] p-7" aria-labelledby="look-h">
            <p id="look-h" className="eyebrow text-slate-500">What we look for</p>
            {CHECKS.map((c) => (
              <div key={c.title} className="flex gap-3">
                <c.icon className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" aria-hidden />
                <p className="text-base leading-relaxed text-slate-700">
                  <b className="font-semibold text-navy-900">{c.title}</b> — {c.text}
                </p>
              </div>
            ))}
            <a href={href('how')} className="btn-link mt-1">
              Read how the rating works <ArrowRight className="h-4 w-4" aria-hidden />
            </a>
          </div>
        </div>
      </section>

      <section className="container-page grid gap-5 md:grid-cols-2">
        <div className="flex gap-4 rounded-2xl border border-slate-200 p-6">
          <Lock className="mt-1 h-7 w-7 shrink-0 text-teal-700" aria-hidden />
          <p className="text-base leading-relaxed text-navy-900">
            <b className="font-semibold">Your information stays private.</b> We don’t save the job post, the screenshot, or anything you type. Close the
            page and it is gone.
          </p>
        </div>
        <Disclaimer />
      </section>
    </>
  );
}
