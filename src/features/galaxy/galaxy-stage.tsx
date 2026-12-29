import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { transitionRef } from '@/components/transitionRef';
import { DRAFT_CATEGORIES, galaxyProjects } from './categories';
import { GalaxyEngine, type View } from './engine';
import GalaxyList from './galaxy-list';
import GalaxyReadout from './galaxy-readout';

const START: View = { level: 0, active: null, activeKey: '', category: null, touch: false };
const coarse = () => window.matchMedia('(pointer: coarse)').matches;

/** The canvas and the few controls around it. React renders only when the view changes, never per frame. */
export default function GalaxyStage({ onFail }: { onFail: () => void }) {
  const navigate = useNavigate();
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
    // Lets the frame-time script move the camera; remove when this stops being a prototype.
    const w = window as unknown as { __galaxy?: GalaxyEngine };
    w.__galaxy = engine;
    return () => {
      engineRef.current = null;
      delete w.__galaxy;
      engine.dispose();
    };
  }, [navigate, onFail]);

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

      <div className='pg-screen' aria-hidden='true' />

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
        {/* Where you are. Zooming changes it; each earlier step is a way back out. */}
        <nav className='gx-path' aria-label='Where you are'>
          {view.level > 0 && view.category !== null ? (
            <>
              <button type='button' onClick={() => engineRef.current?.toLevel(0)}>
                All
              </button>
              <span aria-hidden='true'>/</span>
              {view.level === 2 ? (
                <button type='button' onClick={() => engineRef.current?.toLevel(1)}>
                  {DRAFT_CATEGORIES[view.category].name}
                </button>
              ) : (
                <span className='gx-here'>{DRAFT_CATEGORIES[view.category].name}</span>
              )}
            </>
          ) : (
            hint && <span>{coarse() ? 'Drag to move, pinch to zoom in' : 'Scroll to move, pinch to zoom in'}</span>
          )}
        </nav>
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
            disabled={view.level === 2}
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
