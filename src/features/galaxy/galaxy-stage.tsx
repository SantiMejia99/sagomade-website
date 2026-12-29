import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { transitionRef } from '@/components/transitionRef';
import { GalaxyEngine, type View } from './engine';
import GalaxyList from './galaxy-list';
import GalaxyReadout from './galaxy-readout';
import { galaxyProjects } from './projects';

const START: View = { level: 0, active: null, activeKey: '', touch: false };
const coarse = () => window.matchMedia('(pointer: coarse)').matches;

/** The canvas and the few controls around it. React renders only when the view changes, never per frame. */
export default function GalaxyStage({ onFail, lit }: { onFail: () => void; lit: boolean }) {
  const navigate = useNavigate();
  const visit = useLocation().key;
  const hostRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GalaxyEngine | null>(null);
  const [view, setView] = useState(START);
  const [hint, setHint] = useState(true);
  const [listOpen, setListOpen] = useState(false);
  const listButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let engine: GalaxyEngine;
    try {
      engine = new GalaxyEngine(hostRef.current!, {
        onView: setView,
        onTravel: () => setHint(false),
        onFail,
        onOpen: id => {
          const go = () => navigate(`/projects/${id}`);
          if (transitionRef.current) transitionRef.current.navigate(go, '#0d0d0d');
          else go();
        },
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
  }, [navigate, onFail]);

  // Dark while the site boots; the projects come up as the boot screen opens.
  useEffect(() => {
    if (lit) engineRef.current?.wake();
  }, [lit]);

  // The logo, pressed while already home: back out to all projects.
  const arrived = useRef(visit);
  useEffect(() => {
    if (visit === arrived.current) return;
    arrived.current = visit;
    engineRef.current?.out();
  }, [visit]);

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
