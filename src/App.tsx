import './App.css';
import { lazy, memo, useEffect, useState, type ComponentType } from 'react';
import { BrowserRouter as Router, Navigate, Route, Routes } from 'react-router-dom';
import Contact from './pages/contact';
import NotFound from './pages/NotFound';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { Analytics } from '@vercel/analytics/react';
import { projectIdOf } from './features/shell/pages-state';
import Shell from './features/shell/Shell';

/**
 * Like lazy(), but a page whose code is already here renders at once. lazy() always shows its fallback first, and React
 * keeps a fallback up for 300 ms.
 */
function lazyPage<P extends object>(load: () => Promise<{ default: ComponentType<P> }>) {
  let loaded: ComponentType<P> | undefined;
  const preload = () =>
    load().then(module => {
      loaded = module.default;
      return module;
    });
  const Lazy = lazy(preload) as unknown as ComponentType<P>;
  function Page(props: P) {
    const [Content] = useState(() => loaded ?? Lazy);
    return <Content {...props} />;
  }
  return { Page, preload };
}

// About and project pages pull in heavy deps (headlessui, projectData.json), so they load as separate chunks.
const { Page: About, preload: loadAbout } = lazyPage(() => import('./pages/about'));
const { Page: ProjectPage, preload: loadProjectPage } = lazyPage(() => import('./pages/projects/projects-page'));

// Prefetch the lazy chunks once the browser is idle, so the loading screen
// has nothing to wait for when a page is opened.
function usePrefetchRoutes() {
  useEffect(() => {
    const prefetch = () => {
      void loadAbout();
      void loadProjectPage();
    };
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(prefetch, { timeout: 3000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(prefetch, 2000);
    return () => clearTimeout(id);
  }, []);
}

/** The page at an address. The home is not one of them: it is always there, behind them. */
const SitePage = memo(function SitePage({ path }: { path: string }) {
  const project = projectIdOf(path);
  if (project) return <ProjectPage params={{ id: project }} />;
  if (path === '/about') return <About />;
  if (path === '/contact') return <Contact />;
  return <NotFound />;
});

function App() {
  usePrefetchRoutes();

  return (
    <>
      <Analytics />
      <SpeedInsights />
      <Router basename='/'>
        <Routes>
          <Route path='/lab/galaxy' element={<Navigate to='/' replace />} />
          <Route path='*' element={<Shell Page={SitePage} />} />
        </Routes>
      </Router>
    </>
  );
}

export default App;
