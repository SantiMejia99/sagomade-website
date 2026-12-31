import '../story.css';
import './glyph.css';
import './problems.css';
import './espacio-ideal.css';
import { useRef, useState, type ReactNode } from 'react';
import { Image } from '@/components/ui/image';
import { InteractiveHoverButton } from '@/components/ui/interactive-hover-button';
import Chapter, { Points } from '../Chapter';
import DeepDive from '../DeepDive';
import { useSeen } from '../hooks';
import type { StoryProject } from '../types';
import Alphabet from './Alphabet';
import Board from './Board';
import FullStory, { type Part } from './FullStory';
import Glyph from './Glyph';
import Overview from './Overview';
import Problems from './Problems';
import Specimen from './Specimen';
import Timeline from './Timeline';

const HALF = '(min-width: 900px) 700px, 100vw';
const FULL = '(min-width: 1500px) 1440px, 100vw';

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
  const [open, setOpen] = useState(false);
  const overview = (project.overview ?? '').split(/\n+/).flatMap(text => text.trim() || []);
  const [industry, ...vision] = project.context;
  const facts = [`Role: ${project.role}`, `Team: ${project.team}`, `Duration: ${project.duration}`];

  const parts: Part[] = [
    { title: 'The Vision', items: project.accordionContextData ?? [] },
    { title: 'Research & Insights', items: project.accordionResearchData ?? [] },
    { title: 'Solution', items: project.accordionSolutionData ?? [] },
    { title: 'Impact & Reflection', items: project.accordionImpactData ?? [] },
  ];

  return (
    <article className='story'>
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

      <Overview paragraphs={overview} />

      <Chapter id='vision' title='The Vision'>
        <Points points={vision} />
      </Chapter>

      <Chapter id='problem' title='Problem' />
      <figure className='story-figure'>
        <Problems />
      </figure>

      <Chapter id='research' title='Research & Insights'>
        <Points points={project.research} />
      </Chapter>
      <figure className='story-figure'>
        <Board />
      </figure>

      <Chapter id='process' title='Process' />
      <figure className='story-figure'>
        <Timeline />
      </figure>

      <Chapter id='solution' title='Solution'>
        <Points points={project.solution} />
      </Chapter>
      <figure className='story-figure'>
        <Alphabet />
      </figure>
      <div className='story-figure'>
        <Specimen />
      </div>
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

      <Chapter id='impact' title='Impact & Reflection'>
        <Points points={project.impact} />
      </Chapter>
      <figure className='story-figure'>
        <Laid>
          <Image src={project.images[6]} alt='The logo as metal signage' aspectRatio='natural' sizes={FULL} />
        </Laid>
      </figure>

      <DeepDive
        open={open}
        onToggle={setOpen}
        hint='The full story behind each chapter'
        sign={
          <span className='ei-dive-sign'>
            {[...'IDEAL'].map((char, i) => (
              <Glyph key={i} char={char} />
            ))}
          </span>
        }
      >
        <FullStory parts={parts} />
      </DeepDive>
      {project.liveUrl && (
        <div className='story-end'>
          <InteractiveHoverButton href={project.liveUrl}>Download My Catalogue</InteractiveHoverButton>
        </div>
      )}
    </article>
  );
}
