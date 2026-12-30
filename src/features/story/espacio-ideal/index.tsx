import '../story.css';
import './espacio-ideal.css';
import { useRef } from 'react';
import TypographyPlayground from '@/components/ui/font-playground';
import { Image } from '@/components/ui/image';
import { InteractiveHoverButton } from '@/components/ui/interactive-hover-button';
import Chapter, { Points } from '../Chapter';
import DeepDive from '../DeepDive';
import { useSeen } from '../hooks';
import type { StoryProject } from '../types';
import Alphabet from './Alphabet';
import Board from './Board';
import Letter from './Letter';
import Problems from './Problems';
import Timeline from './Timeline';

const HALF = '(min-width: 900px) 700px, 100vw';
const FULL = '(min-width: 1500px) 1440px, 100vw';

/** The first letter of the article, from the typeface it is about. */
function DropCap({ char }: { char: string }) {
  const place = useRef<HTMLSpanElement>(null);
  const seen = useSeen(place);
  return (
    <span ref={place} className='ei-dropcap'>
      <Letter char={char} play={seen ? 1 : 0} />
      <span className='sr-only'>{char}</span>
    </span>
  );
}

export default function EspacioIdeal({ project }: { project: StoryProject }) {
  const [lead = '', ...more] = (project.overview ?? '').split(/\n+/).filter(text => text.trim());
  const [industry, ...vision] = project.context;
  const facts = [
    ['Role', project.role],
    ['Team', project.team],
    ['Duration', project.duration],
  ];

  return (
    <article className='story'>
      <div className='story-text'>
        <h2 data-section='project-details' className='sr-only scroll-mt-32'>
          Project Details
        </h2>
        <dl className='story-facts'>
          {facts.map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
          {[industry.replace(/<[^>]*>/g, ''), ...project.technologies].map(line => {
            const [name, ...value] = line.split(':');
            return (
              <div key={name} data-wide>
                <dt>{name}</dt>
                <dd>{value.join(':').trim()}</dd>
              </div>
            );
          })}
        </dl>
      </div>

      <Chapter id='overview' name='Overview' title='From drawn lines to drawn letters'>
        <p className='story-lead'>
          <DropCap char={lead.charAt(0)} />
          {lead.slice(1)}
        </p>
        {more.map(text => (
          <p key={text}>{text}</p>
        ))}
      </Chapter>

      <Chapter id='vision' name='The Vision' title='A precise studio with a generic voice'>
        <Points points={vision} />
        <DeepDive items={project.accordionContextData} />
      </Chapter>

      <Chapter id='problem' name='Problem' title='Six things the letters had to solve'>
        {null}
      </Chapter>
      <figure className='story-figure'>
        <Problems />
      </figure>

      <Chapter id='research' name='Research & Insights' title='The system was already in the sketches'>
        <Points points={project.research} />
        <DeepDive items={project.accordionResearchData} />
      </Chapter>
      <figure className='story-figure'>
        <Board />
      </figure>

      <Chapter id='process' name='Process' title='Six months, from proportions to final proofs'>
        {null}
      </Chapter>
      <figure className='story-figure'>
        <Timeline />
      </figure>

      <Chapter id='solution' name='Solution' title='Twenty-six small constructions'>
        <Points points={project.solution} />
        <DeepDive items={project.accordionSolutionData} />
      </Chapter>
      <figure className='story-figure'>
        <Alphabet />
      </figure>
      <div className='story-figure'>
        <TypographyPlayground fontWeight='400' />
      </div>
      <figure className='story-figure story-pair'>
        <Image src={project.images[0]} alt='The studio’s letterhead' aspectRatio='4/3' sizes={HALF} />
        <Image src={project.images[3]} alt='A poster of the letters over a floor plan' aspectRatio='4/3' sizes={HALF} />
      </figure>
      <figure className='story-figure'>
        <Image src={project.images[6]} alt='The logo as metal signage' aspectRatio='natural' sizes={FULL} />
      </figure>

      <Chapter id='impact' name='Impact & Reflection' title='From renting a font to owning a voice'>
        <Points points={project.impact} />
        <DeepDive items={project.accordionImpactData} />
        <blockquote>
          The most powerful asset isn’t something new; it’s the refinement of what was already there.
        </blockquote>
        {project.liveUrl && (
          <div className='story-end'>
            <InteractiveHoverButton href={project.liveUrl}>Download My Catalogue</InteractiveHoverButton>
          </div>
        )}
      </Chapter>
    </article>
  );
}
