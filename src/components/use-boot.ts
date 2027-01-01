import { useState } from 'react';

// Look, timing and words are the owner's call; change them here. All times in ms.
export const BOOT = {
  darkMs: 260, // only a cursor
  headMs: 170, // between the opening lines
  projectMs: 62, // between projects, when they are already loaded
  waitMs: 4000, // a slow connection stops holding things up after this long
  pauseMs: 240, // before the prompt
  typeMs: 55, // per letter of the command
  holdMs: 700, // long enough to read the last line
  leaveMs: 520, // the void opens
  command: 'ENTER',
  hint: 'Move, drag or scroll anywhere.',
};

export const pad = (n: number) => String(n).padStart(2, '0');

const SEEN = 'hasSeenHomeLoading';

/** Whether to boot: once per visit, or any time with ?boot in the address. */
export function shouldBoot() {
  if (new URLSearchParams(window.location.search).has('boot')) return true;
  return sessionStorage.getItem(SEEN) !== 'true';
}

/**
 * State for a page that boots first: `booting` shows the screen, `lit` turns true as it starts to open. `covered`: another page
 * lies over it, and it waits to be seen. `behind`: it is seen around a window, which the screen would cover, so it does not boot.
 */
export function useBoot(covered: boolean, behind: boolean) {
  const first = () => (covered ? 'waiting' : !behind && shouldBoot() ? 'booting' : 'done');
  const [stage, setStage] = useState<'waiting' | 'booting' | 'opening' | 'done'>(first);
  if (stage === 'waiting' && !covered) setStage(first());
  const open = () => {
    sessionStorage.setItem(SEEN, 'true');
    setStage('opening');
  };
  return {
    booting: stage === 'booting' || stage === 'opening',
    lit: stage === 'opening' || stage === 'done',
    open,
    done: () => setStage('done'),
  };
}
