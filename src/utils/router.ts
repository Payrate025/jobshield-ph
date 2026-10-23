import { useEffect, useState } from 'react';

export type Route = 'home' | 'analyze' | 'results' | 'how' | 'about' | 'admin';

const ROUTES: Route[] = ['home', 'analyze', 'results', 'how', 'about', 'admin'];

function parse(hash: string): Route {
  const key = hash.replace(/^#\/?/, '').split(/[?#]/)[0];
  return (ROUTES as string[]).includes(key) ? (key as Route) : 'home';
}

/** Tiny hash router: no dependency, works from a single static file and supports Back/Forward. */
export function useHashRoute(): [Route, (r: Route) => void] {
  const [route, setRoute] = useState<Route>(() => parse(window.location.hash));
  useEffect(() => {
    const onChange = () => {
      setRoute(parse(window.location.hash));
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  const navigate = (r: Route) => {
    const target = r === 'home' ? '#/' : `#/${r}`;
    if (window.location.hash === target) window.scrollTo({ top: 0, behavior: 'smooth' });
    else window.location.hash = target;
  };
  return [route, navigate];
}

export const href = (r: Route) => (r === 'home' ? '#/' : `#/${r}`);
