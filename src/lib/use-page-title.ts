import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Keeps the tab title in step with client-side navigation. The first page already has its title in the HTML that was
 * served, so the page list (which brings projectData.json with it) loads only once the visitor moves on.
 */
export function usePageTitle() {
  const { pathname } = useLocation();
  const titledPath = useRef(pathname);

  useEffect(() => {
    if (titledPath.current === pathname) return;
    titledPath.current = pathname;
    void import('./page-meta').then(({ pageTitle }) => {
      document.title = pageTitle(titledPath.current);
    });
  }, [pathname]);
}
