import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { GalaxyEngine, type View } from './engine';
import GalaxyList from './galaxy-list';
import GalaxyReadout from './galaxy-readout';
import { galaxyProjects } from './projects';

const START: View = { level: 0, active: null, activeKey: '', touch: false };
const coarse = () => window.matchMedia('(pointer: coarse)').matches;

/** A drawing the browser took away is built again, unless that keeps happening. */
const LOST = { times: 3, withinMs: 30_000 };

export type StageProps = {
  onOpen: (projectId: number) => void;
  onFail: () => void;
  lit: boolean;
  /** A page covers all of it: nothing is drawn or played. */
  paused: boolean;
  /** No page is in front of it. */
  front: boolean;
  /** A small window lies over it, so it does not answer every move of the pointer. */
  calm: boolean;
  /** Goes up each time the logo is pressed while the home is in front already. */
  presses: number;
};

/** The canvas and the few controls around it. React renders only when the view changes, never per frame. */
export default function GalaxyStage({ onOpen, onFail, lit, paused, front, calm, presses }: StageProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GalaxyEngine | null>(null);
  const [view, setView] = useState(START);
  const [hint, setHint] = useState(true);
  const [listOpen, setListOpen] = useState(false);
  const listButton = useRef<HTMLButtonElement>(null);

  // Built again after a loss, but not before it is seen: what took it away may be a page that needs the memory.
  const [build, setBuild] = useState(0);
  const [lost, setLost] = useState(false);
  const losses = useRef<number[]>([]);
  if (lost && !paused) {
    setLost(false);
    setBuild(build + 1);
  }

  // Not a reason to build it again: the router hands out a new one with every address.
  const open = useRef(onOpen);
  useLayoutEffect(() => {
    open.current = onOpen;
  }, [onOpen]);

  useLayoutEffect(() => {
    let engine: GalaxyEngine;
    try {
      engine = new GalaxyEngine(hostRef.current!, {
        onView: setView,
        onTravel: () => setHint(false),
        onLost: () => {
          const now = performance.now();
          losses.current = [...losses.current.filter(at => now - at < LOST.withinMs), now];
          if (losses.current.length >= LOST.times) onFail();
          else setLost(true);
        },
        onOpen: id => open.current(id),
      });
    } catch {
      onFail();
      return;
    }
    engineRef.current = engine;
    // Lets the frame-time script move the camera, on localhost only.
    const w = window as unknown as { __galaxy?: GalaxyEngine };
    if (window.location.hostname === 'localhost') w.__galaxy = engine;
    return () => {
      engineRef.current = null;
      delete w.__galaxy;
      engine.dispose();
    };
  }, [onFail, build]);

  useLayoutEffect(() => engineRef.current?.setCalm(calm), [calm, build]);
  // Dark while the site boots; the projects come up as the boot screen opens. Before the first drawing that is seen.
  useLayoutEffect(() => {
    if (lit) engineRef.current?.wake();
  }, [lit, build]);
  useLayoutEffect(() => engineRef.current?.setPaused(paused), [paused, build]);
  useLayoutEffect(() => engineRef.current?.setFront(front), [front, build]);

  // The logo, pressed while already home: back out to all projects.
  const answered = useRef(presses);
  useEffect(() => {
    if (presses === answered.current) return;
    answered.current = presses;
    engineRef.current?.out();
  }, [presses]);

  const attachReadout = useCallback((el: HTMLElement | null) => engineRef.current?.setReadout(el), []);

  return (
    <div ref={hostRef} className='gx-stage'>
      {view.active !== null && (
        <GalaxyReadout
          key={view.activeKey}
          project={galaxyProjects[view.active]}
          touch={view.touch || coarse()}
          attach={attachReadout}
        />
      )}

      <nav
        className='gx-list'
        data-gx-ui
        data-gx-scroll
        data-open={listOpen ? '' : undefined}
        aria-label='All projects'
        onKeyDown={e => {
          if (e.key !== 'Escape') return;
          e.stopPropagation();
          setListOpen(false);
          listButton.current?.focus();
        }}
      >
        <GalaxyList onFocusProject={i => engineRef.current?.toProject(i)} />
      </nav>

      <div className='gx-bar' data-gx-ui>
        <div className='gx-path'>
          {view.level === 1 ? (
            <button type='button' onClick={() => engineRef.current?.out()}>
              All projects
            </button>
          ) : (
            hint && <span>{coarse() ? 'Drag to move, pinch to zoom' : 'Scroll to move, pinch to zoom'}</span>
          )}
        </div>
        <div className='gx-tools'>
          <button
            type='button'
            className='gx-zoom'
            aria-label='Zoom out'
            disabled={view.level === 0}
            onClick={() => engineRef.current?.out()}
          >
            −
          </button>
          <button
            type='button'
            className='gx-zoom'
            aria-label='Zoom in'
            disabled={view.level === 1}
            onClick={() => engineRef.current?.in()}
          >
            +
          </button>
          <button ref={listButton} type='button' aria-expanded={listOpen} onClick={() => setListOpen(o => !o)}>
            List
          </button>
        </div>
      </div>
    </div>
  );
}
