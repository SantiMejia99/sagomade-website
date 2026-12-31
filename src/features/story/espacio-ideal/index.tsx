import '../story.css';
import './glyph.css';
import './problems.css';
import './espacio-ideal.css';
import { useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { Image } from '@/components/ui/image';
import { InteractiveHoverButton } from '@/components/ui/interactive-hover-button';
import Chapter, { Points } from '../Chapter';
import DeepDive, { sentencesOf } from '../DeepDive';
import { useSeen } from '../hooks';
import type { Detail, StoryProject } from '../types';
import Alphabet from './Alphabet';
import Board from './Board';
import { BuildDive, DrawingDive, WordsDive } from './Dives';
import Glyph from './Glyph';
import { BuildOpening, ReadOpening } from './Opening';
import Options, { FIRST, type Choice, type DiveStyle } from './Options';
import Owning from './Owning';
import Problems from './Problems';
import Specimen from './Specimen';
import Timeline from './Timeline';

const HALF = '(min-width: 900px) 700px, 100vw';
const FULL = '(min-width: 1500px) 1440px, 100vw';

const HINTS: Record<DiveStyle, string> = {
  drawing: 'Walk through the drawing',
  words: 'Explore the ideas word by word',
  build: 'Read, and build the letter',
};
/** When every chapter has its own style. */
const MIXED = { vision: 'drawing', research: 'words', solution: 'build', impact: 'build' } as const;
/** The letter each chapter builds. */
const LETTER = { vision: 'I', research: 'D', solution: 'E', impact: 'A' } as const;
type DiveId = keyof typeof MIXED;

/** A picture that is laid down line by line, like the letters. */
function Laid({ children }: { children: ReactNode }) {
  const place = useRef<HTMLDivElement>(null);
  const seen = useSeen(place);
  return (
    <div ref={place} className='ei-laid' data-seen={seen || undefined}>
      {children}
    </div>
  );
}

export default function EspacioIdeal({ project }: { project: StoryProject }) {
  const story = useRef<HTMLElement>(null);
  const [choice, setChoice] = useState<Choice>(FIRST);
  const [open, setOpen] = useState<Partial<Record<DiveId, boolean>>>({});
  const layout = choice.chapters;

  const overview = (project.overview ?? '').split(/\n+/).flatMap(text => text.trim() || []);
  const [industry, ...vision] = project.context;
  const facts = [`Role: ${project.role}`, `Team: ${project.team}`, `Duration: ${project.duration}`];

  const choose = (next: Choice, at: string) => {
    flushSync(() => {
      setChoice(next);
      if (at === 'vision' && next.dive !== choice.dive) setOpen({ vision: true });
    });
    const place = story.current!.querySelector(
      at === 'vision' ? '.story-dive' : `[data-section="${at.replace('-title', '')}"]`
    );
    place?.scrollIntoView({ block: 'start', behavior: 'instant' });
  };

  const dive = (id: DiveId, items?: Detail[]) => {
    if (!items) return null;
    const style = choice.dive === 'mixed' ? MIXED[id] : choice.dive;
    const sentences = sentencesOf(items);
    return (
      <DeepDive
        key={style}
        open={open[id] ?? false}
        onToggle={now => setOpen(all => ({ ...all, [id]: now }))}
        hint={HINTS[style]}
        sign={
          <span className='ei-dive-sign'>
            {[...'IDEAL'].map((char, i) => (
              <Glyph key={i} char={char} />
            ))}
          </span>
        }
      >
        {style === 'drawing' && <DrawingDive sentences={sentences} word='IDEAL' />}
        {style === 'words' && <WordsDive sentences={sentences} />}
        {style === 'build' && <BuildDive sentences={sentences} char={LETTER[id]} />}
      </DeepDive>
    );
  };

  return (
    <article ref={story} className='story'>
      <h2 data-section='project-details' className='sr-only scroll-mt-32'>
        Project Details
      </h2>
      <dl className='story-facts'>
        {[...facts, industry.replace(/<[^>]*>/g, ''), ...project.technologies].map((line, i) => {
          const [name, ...value] = line.split(':');
          return (
            <div key={name} data-wide={i >= facts.length || undefined}>
              <dt>{name}</dt>
              <dd>{value.join(':').trim()}</dd>
            </div>
          );
        })}
      </dl>

      {choice.opening === 'build' ? <BuildOpening paragraphs={overview} /> : <ReadOpening paragraphs={overview} />}

      <Chapter id='vision' title='The Vision' layout={layout}>
        <Points points={vision} />
      </Chapter>
      {dive('vision', project.accordionContextData)}

      <Chapter id='problem' title='Problem' />
      <figure className='story-figure'>
        <Problems />
      </figure>

      <Chapter id='research' title='Research & Insights' layout={layout}>
        <Points points={project.research} />
      </Chapter>
      <figure className='story-figure'>
        <Board />
      </figure>
      {dive('research', project.accordionResearchData)}

      <Chapter id='process' title='Process' />
      <figure className='story-figure'>
        <Timeline />
      </figure>

      <Chapter id='solution' title='Solution' layout={layout}>
        <Points points={project.solution} />
      </Chapter>
      <figure className='story-figure'>
        <Alphabet />
      </figure>
      <div className='story-figure'>
        <Specimen />
      </div>
      {dive('solution', project.accordionSolutionData)}
      <figure className='story-figure story-pair'>
        <Laid>
          <Image src={project.images[0]} alt='The studio’s letterhead' aspectRatio='4/3' sizes={HALF} />
        </Laid>
        <Laid>
          <Image
            src={project.images[3]}
            alt='A poster of the letters over a floor plan'
            aspectRatio='4/3'
            sizes={HALF}
          />
        </Laid>
      </figure>
      <figure className='story-figure'>
        <Laid>
          <Image src={project.images[6]} alt='The logo as metal signage' aspectRatio='natural' sizes={FULL} />
        </Laid>
      </figure>

      <Chapter id='impact' title='Impact & Reflection' layout={layout}>
        <Points points={project.impact} />
      </Chapter>
      <div className='story-figure'>
        <Owning />
      </div>
      {dive('impact', project.accordionImpactData)}
      {project.liveUrl && (
        <div className='story-end'>
          <InteractiveHoverButton href={project.liveUrl}>Download My Catalogue</InteractiveHoverButton>
        </div>
      )}
      <Options choice={choice} onChoose={choose} />
    </article>
  );
}
