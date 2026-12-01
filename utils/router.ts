import { useEffect, useState } from 'react';

// Hash-based routes, so every screen has an address and the browser's Back button works on any static host.
export type Route =
  | '/'
  | '/me/details'
  | '/me/design'
  | '/me/get'
  | '/team/data'
  | '/team/design'
  | '/team/check'
  | '/team/get';

const ROUTES: Route[] = ['/', '/me/details', '/me/design', '/me/get', '/team/data', '/team/design', '/team/check', '/team/get'];

function current(): Route {
  const path = window.location.hash.replace(/^#/, '') || '/';
  return (ROUTES as string[]).includes(path) ? (path as Route) : '/';
}

export function navigate(route: Route, options: { replace?: boolean } = {}) {
  const hash = `#${route}`;
  if (options.replace) {
    window.history.replaceState(null, '', hash);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else if (window.location.hash !== hash) {
    window.location.hash = hash;
  }
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(current);
  useEffect(() => {
    const onChange = () => {
      setRoute(current());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}
