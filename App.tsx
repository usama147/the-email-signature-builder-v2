import React, { useEffect } from 'react';
import { ProjectProvider, useProject } from './state/ProjectContext';
import { ToastProvider } from './components/ui/Toast';
import { navigate, useRoute } from './utils/router';
import { HomePage } from './pages/HomePage';
import { DetailsPage } from './pages/DetailsPage';
import { DesignPage } from './pages/DesignPage';
import { ExportPage } from './pages/ExportPage';
import { TeamDataPage } from './pages/TeamDataPage';
import { TeamCheckPage } from './pages/TeamCheckPage';
import { TeamResultsPage } from './pages/TeamResultsPage';

function Routes() {
  const route = useRoute();
  const { project, startProject } = useProject();
  const wantsTeam = route.startsWith('/team');
  const wantsSingle = route.startsWith('/me');

  // A link to a step needs a project of the right kind; start one, or go home rather than show a blank page.
  useEffect(() => {
    if (!project && (wantsTeam || wantsSingle)) {
      startProject(wantsTeam ? 'bulk' : 'single');
      navigate(wantsTeam ? '/team/data' : '/me/details', { replace: true });
    } else if (project && ((wantsTeam && project.mode !== 'bulk') || (wantsSingle && project.mode !== 'single'))) {
      navigate('/', { replace: true });
    }
  }, [project, wantsTeam, wantsSingle, startProject]);

  useEffect(() => {
    const titles: Record<string, string> = {
      '/': 'Email Signature Builder',
      '/me/details': 'Your details · Email Signature Builder',
      '/me/design': 'Design · Email Signature Builder',
      '/me/get': 'Get your signature · Email Signature Builder',
      '/team/data': 'Your team · Email Signature Builder',
      '/team/design': 'Design · Email Signature Builder',
      '/team/check': 'Check · Email Signature Builder',
      '/team/get': 'Get signatures · Email Signature Builder',
    };
    document.title = titles[route] ?? 'Email Signature Builder';
  }, [route]);

  if (route !== '/' && (!project || (wantsTeam && project.mode !== 'bulk') || (wantsSingle && project.mode !== 'single'))) return null;

  switch (route) {
    case '/me/details': return <DetailsPage />;
    case '/me/design':
    case '/team/design': return <DesignPage />;
    case '/me/get': return <ExportPage />;
    case '/team/data': return <TeamDataPage />;
    case '/team/check': return <TeamCheckPage />;
    case '/team/get': return <TeamResultsPage />;
    default: return <HomePage />;
  }
}

export default function App() {
  return (
    <ProjectProvider>
      <ToastProvider>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2" onClick={e => {
          e.preventDefault();
          const main = document.querySelector('main');
          if (main) {
            main.setAttribute('tabindex', '-1');
            main.focus();
          }
        }}>
          Skip to content
        </a>
        <Routes />
      </ToastProvider>
    </ProjectProvider>
  );
}
