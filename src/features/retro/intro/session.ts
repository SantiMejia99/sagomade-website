const KEY = 'hasSeenDeskIntro';

export function hasSeenIntro() {
  try {
    return sessionStorage.getItem(KEY) === 'true';
  } catch {
    return false;
  }
}

export function markIntroSeen() {
  try {
    sessionStorage.setItem(KEY, 'true');
  } catch {
    // Private mode or blocked storage: the intro just plays again.
  }
}

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
