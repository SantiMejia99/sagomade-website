import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { transitionRef } from '@/components/transitionRef';
import { DRAFT_CATEGORIES, galaxyProjects, pad2 } from './categories';
import { GalaxyEngine, type View } from './engine';
import GalaxyList from './galaxy-list';
import GalaxyReadout from './galaxy-readout';

const START: View = { level: 0, category: 0, active: null, hoverCategory: null, touch: false };
const coarse = () => window.matchMedia('(pointer: coarse)').matches;

/** The canvas and the few controls around it. React renders only when the view changes, never per frame. */
export default function GalaxyStage({ onFail }: { onFail: () => void }) {
  const navigate = useNavigate();
  const hostRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GalaxyEngine | null>(null);
  const labelRefs = useRef<(HTMLDivElement | null)[]>([]);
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
    labelRefs.current.forEach((el, i) => engine.setLabel(i, el));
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

  const category = DRAFT_CATEGORIES[view.category];
  const atProject = view.level === 2 && view.active !== null ? galaxyProjects[view.active] : null;

  return (
    <div ref={hostRef} className='gx-stage'>
      <div className='gx-labels' aria-hidden='true'>
        {DRAFT_CATEGORIES.map((c, i) => (
          <div
            key={c.id}
            ref={el => {
              labelRefs.current[i] = el;
            }}
            className='gx-label'
            data-on={view.hoverCategory === i ? '' : undefined}
          >
            <span className='gx-prompt'>&gt; </span>
            {c.name}
            <span className='gx-dim'> {pad2(c.projects.length)}</span>
          </div>
        ))}
      </div>

      {view.active !== null && (
        <GalaxyReadout
          key={view.active}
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
        <div className='gx-path'>
          <button type='button' onClick={() => engineRef.current?.toAll()} aria-current={view.level === 0 || undefined}>
            All
          </button>
          {view.level > 0 && (
            <>
              <span className='gx-dim'>/</span>
              <button
                type='button'
                onClick={() => engineRef.current?.toCategory(view.category)}
                aria-current={view.level === 1 || undefined}
              >
                {category.name}
              </button>
            </>
          )}
          {atProject && (
            <>
              <span className='gx-dim gx-wide'>/</span>
              <span className='gx-here gx-wide'>Project_{pad2(atProject.id)}</span>
            </>
          )}
        </div>
        {hint && (
          <p className='gx-hint' aria-hidden='true'>
            {coarse() ? 'Pinch to travel, drag to look around' : 'Scroll to travel, drag to look around'}
          </p>
        )}
        <div className='gx-tools'>
          <button
            type='button'
            aria-label='Zoom out'
            disabled={view.level === 0}
            onClick={() => engineRef.current?.out()}
          >
            −
          </button>
          <button
            type='button'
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
