import { useState } from 'react';

const SEEN = 'hasSeenHomeLoading';

/** Whether to boot: once per visit, or any time with ?boot in the address. */
function shouldBoot() {
  if (new URLSearchParams(window.location.search).has('boot')) return true;
  return sessionStorage.getItem(SEEN) !== 'true';
}

/** State for a page that boots first: `booting` shows the screen, `lit` turns true as it starts to open. */
export function useBoot() {
  const [booting, setBooting] = useState(shouldBoot);
  const [lit, setLit] = useState(!booting);
  const open = () => {
    sessionStorage.setItem(SEEN, 'true');
    setLit(true);
  };
  return { booting, lit, open, done: () => setBooting(false) };
}
