import { ArrowRight, ClipboardPaste, Fingerprint, ListChecks, Lock, MailWarning, Search, ShieldAlert } from 'lucide-react';
import { Disclaimer } from '../components/ui';
import { href } from '../utils/router';

const STEPS = [
  { icon: ClipboardPaste, title: 'Paste the job post', text: 'Copy the words, or take a screenshot of it.' },
  { icon: Search, title: 'We check it for you', text: 'Three checks run on this device in about a second.' },
  { icon: ListChecks, title: 'See what to do next', text: 'A clear rating and simple safety steps.' },
];

const CHECKS = [
  { icon: ShieldAlert, title: 'Scam words and promises', text: '“Guaranteed income”, “pay a processing fee”, “urgent hiring, slots are limited”.' },
  { icon: Fingerprint, title: 'Requests for your personal information', text: 'Government IDs, GCash, Maya or bank details, and fees asked before you are hired.' },
  { icon: MailWarning, title: 'Company and contact details', text: 'Free email like Gmail, a missing company name, chat-only contact, or pay that is too good.' },
];

export function HomePage() {
  return (
    <>
      <section className="border-b-2 border-slate-200">
        <div className="container-narrow py-14 text-center sm:py-20">
          <h1 className="text-3xl font-bold leading-tight text-navy-900 sm:text-5xl">Is this job offer safe?</h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-slate-700 sm:text-xl">
            Paste the job post or a screenshot of it, and we will tell you if it looks risky — in simple words.
          </p>
          <a href={href('analyze')} className="btn mx-auto mt-9 min-h-[3.75rem] rounded-2xl bg-teal-700 px-10 text-xl text-white hover:bg-teal-600 sm:text-2xl">
            Check a job post <ArrowRight className="h-7 w-7" aria-hidden />
          </a>
          <p className="mt-5 text-lg text-slate-700">Free · No sign-up · Nothing is saved</p>
        </div>
      </section>

      <section className="container-page py-14" aria-labelledby="how-h">
        <h2 id="how-h" className="text-center text-2xl font-bold text-navy-900">How it works</h2>
        <ol className="mt-8 grid gap-5 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="rounded-2xl border-2 border-slate-200 p-7 text-center">
              <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-teal-50">
                <s.icon className="h-10 w-10 text-teal-700" aria-hidden />
              </span>
              <p className="mt-4 text-base font-bold uppercase tracking-wide text-teal-700">Step {i + 1}</p>
              <h3 className="mt-1 text-xl font-bold text-navy-900">{s.title}</h3>
              <p className="mt-2 text-lg leading-relaxed text-slate-700">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="container-page" aria-labelledby="ss-h">
        <div className="flex flex-col items-center gap-5 rounded-2xl bg-teal-50 p-7 text-center md:flex-row md:text-left">
          <div className="flex-1">
            <h2 id="ss-h" className="text-xl font-bold text-navy-900">Works with screenshots too</h2>
            <p className="mt-2 text-lg leading-relaxed text-slate-700">
              Saw the job on Facebook or Messenger? Take a screenshot, then paste it on the next page. We read the words for you.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2" aria-label="Windows: Win plus Shift plus S, then Control plus V">
            <kbd className="key">⊞ Win</kbd>+<kbd className="key">Shift</kbd>+<kbd className="key">S</kbd>
            <span className="px-2 text-lg font-bold">then</span>
            <kbd className="key">Ctrl</kbd>+<kbd className="key">V</kbd>
          </div>
        </div>
      </section>

      <section className="container-page py-14" aria-labelledby="look-h">
        <h2 id="look-h" className="text-2xl font-bold text-navy-900">What we look for</h2>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {CHECKS.map((c) => (
            <div key={c.title} className="rounded-2xl border-2 border-slate-200 p-6">
              <c.icon className="h-9 w-9 text-teal-700" aria-hidden />
              <h3 className="mt-3 text-lg font-bold text-navy-900">{c.title}</h3>
              <p className="mt-2 text-lg leading-relaxed text-slate-700">{c.text}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 text-lg text-slate-700">
          Want the details of the scoring?{' '}
          <a href={href('how')} className="btn-link">
            Read how the rating works <ArrowRight className="h-4 w-4" aria-hidden />
          </a>
        </p>
      </section>

      <section className="container-page grid gap-5 md:grid-cols-2">
        <div className="flex gap-4 rounded-2xl bg-slate-100 p-6">
          <Lock className="mt-1 h-9 w-9 shrink-0 text-navy-900" aria-hidden />
          <p className="text-lg leading-relaxed text-navy-900">
            <b>Your information stays private.</b> We don’t save the job post, the screenshot, or anything you type. Close the page and it is
            gone.
          </p>
        </div>
        <Disclaimer />
      </section>
    </>
  );
}
