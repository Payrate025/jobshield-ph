import { Component, useEffect, useRef, useState, type ReactNode } from 'react';
import { Footer, Navbar, type TextSize } from './components/Layout';
import { ProcessingState } from './components/ProcessingState';
import { AdminPage } from './pages/AdminPage';
import { AssessPage, EMPTY_FIELDS } from './pages/AssessPage';
import { HomePage } from './pages/HomePage';
import { AboutPage, HowItWorksPage } from './pages/InfoPages';
import { ResultsPage } from './pages/ResultsPage';
import { evaluatePosting } from './services/assessmentEngine';
import { cloneDefaultConfig } from './services/config';
import type { AssessmentConfig, AssessmentReport, InputMode, JobPosting, PostingFormFields } from './types';
import { useHashRoute } from './utils/router';

/**
 * All state lives in React memory only. Nothing is written to localStorage,
 * sessionStorage, cookies, a server or the console (stateless design, NFR-05/07).
 * Reloading the page or choosing "New assessment" clears the posting and the report.
 */
export default function App() {
  const [route, navigate] = useHashRoute();
  const [config, setConfig] = useState<AssessmentConfig>(cloneDefaultConfig);
  const [mode, setMode] = useState<InputMode>('paste');
  const [text, setText] = useState('');
  const [fields, setFields] = useState<PostingFormFields>(EMPTY_FIELDS);
  const [report, setReport] = useState<AssessmentReport | null>(null);
  const [processing, setProcessing] = useState(false);
  const [step, setStep] = useState(0);
  const [engineError, setEngineError] = useState<string | null>(null);
  const [textSize, setTextSize] = useState<TextSize>(2);
  const timers = useRef<number[]>([]);

  // Text size (A / A+ / A++): kept in memory only, applied as a class on <html>.
  useEffect(() => {
    const el = document.documentElement;
    el.classList.remove('ts-1', 'ts-2', 'ts-3');
    el.classList.add(`ts-${textSize}`);
  }, [textSize]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const analyze = (posting: JobPosting) => {
    if (processing) return; // guard against double submission
    setEngineError(null);
    setProcessing(true);
    setStep(0);
    let result: AssessmentReport;
    try {
      result = evaluatePosting(posting, config);
    } catch {
      setProcessing(false);
      setEngineError('The assessment could not be completed. Please check the input and try again.');
      return;
    }
    // Short staged display so the three checks are visible during a demo (~1.2 s total).
    [350, 700, 1000].forEach((ms, i) => timers.current.push(window.setTimeout(() => setStep(i + 1), ms)));
    timers.current.push(
      window.setTimeout(() => {
        setReport(result);
        setProcessing(false);
        navigate('results');
      }, 1250),
    );
  };

  const resetAll = () => {
    setReport(null);
    setText('');
    setFields(EMPTY_FIELDS);
    setMode('paste');
    navigate('analyze');
  };

  let page: ReactNode;
  switch (route) {
    case 'analyze':
      page = (
        <AssessPage
          mode={mode}
          setMode={setMode}
          text={text}
          setText={setText}
          fields={fields}
          setFields={setFields}
          processing={processing}
          onAnalyze={analyze}
        />
      );
      break;
    case 'results':
      page = <ResultsPage report={report} onNewAssessment={resetAll} onEditPosting={() => navigate('analyze')} />;
      break;
    case 'how':
      page = <HowItWorksPage />;
      break;
    case 'about':
      page = <AboutPage />;
      break;
    case 'admin':
      page = <AdminPage config={config} onSave={setConfig} />;
      break;
    default:
      page = <HomePage />;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar route={route} textSize={textSize} onTextSize={setTextSize} />
      <main className="flex-1">
        {engineError && (
          <div className="container-page pt-4">
            <p role="alert" className="rounded-xl border-2 border-danger-700 bg-danger-50 px-4 py-3 text-lg text-danger-800">
              {engineError}
            </p>
          </div>
        )}
        <ErrorBoundary key={route}>{page}</ErrorBoundary>
      </main>
      <Footer />
      {processing && <ProcessingState done={step} />}
    </div>
  );
}

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return (
        <div className="container-page py-20 text-center">
          <h1 className="text-3xl font-bold text-navy-900">Something went wrong on this page</h1>
          <p className="mt-2 text-lg text-slate-700">No data was saved. Go back and try again.</p>
          <a href="#/analyze" className="btn-primary mt-6">
            Back to Check a job post
          </a>
        </div>
      );
    return this.props.children;
  }
}
