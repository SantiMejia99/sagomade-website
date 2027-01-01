import '../story.css';
import './glyph.css';
import './problems.css';
import './espacio-ideal.css';
import { Image } from '@/components/ui/image';
import { PageButton } from '@/components/ui/page-button';
import { DownloadIcon } from '@/components/ui/page-button-icons';
import { DetailDialog } from '@/components/ui/detail-dialog';
import Chapter from '../Chapter';
import Telling from '../Telling';
import { tie } from '../tie';
import type { Detail, StoryProject } from '../types';
import Alphabet from './Alphabet';
import Board from './Board';
import Overview from './Overview';
import { IN_DEEP_DIVES, IN_IMPACT, IN_RESEARCH, IN_SOLUTION, IN_VISION } from './pictures';
import Problems from './Problems';
import Specimen from './Specimen';
import Timeline from './Timeline';

const HALF = '(min-width: 900px) 700px, 100vw';
const FULL = '(min-width: 1500px) 1440px, 100vw';

/** The small button beside a chapter that opens its longer telling. */
function DeepDive({ items }: { items?: Detail[] }) {
  return items?.map(item => (
    <DetailDialog key={item.content} item={item}>
      <Telling texts={paragraphsOf(item.content)} pictures={IN_DEEP_DIVES} />
    </DetailDialog>
  ));
}
const paragraphsOf = (text: string) => text.split(/\n+/).flatMap(paragraph => paragraph.trim() || []);

export default function EspacioIdeal({ project }: { project: StoryProject }) {
  const [industry, ...vision] = project.context;
  const facts = [`Role: ${project.role}`, `Team: ${project.team}`, `Duration: ${project.duration}`];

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
              <dd>{tie(value.join(':').trim().replace(/\.$/, '').replace(' /', '\u00a0/'))}</dd>
            </div>
          );
        })}
      </dl>

      <Overview text={project.overview ?? ''} />

      <Chapter id='vision' title='The Vision' more={<DeepDive items={project.accordionContextData} />}>
        <Telling texts={vision} pictures={IN_VISION} named />
      </Chapter>

      <Chapter id='problem' title='Problem' />
      <figure className='story-figure'>
        <Problems />
      </figure>

      <Chapter id='research' title='Research & Insights' more={<DeepDive items={project.accordionResearchData} />}>
        <Telling texts={project.research} pictures={IN_RESEARCH} named />
      </Chapter>
      <figure className='story-figure'>
        <Board />
      </figure>

      <Chapter id='process' title='Process' />
      <figure className='story-figure'>
        <Timeline />
      </figure>

      <Chapter id='solution' title='Solution' more={<DeepDive items={project.accordionSolutionData} />}>
        <Telling texts={project.solution} pictures={IN_SOLUTION} named />
      </Chapter>
      <figure className='story-figure'>
        <Alphabet />
      </figure>
      <div className='story-figure'>
        <Specimen />
      </div>
      <figure className='story-figure story-pair'>
        <Image src={project.images[0]} alt='The studio’s letterhead' aspectRatio='4/3' sizes={HALF} />
        <Image src={project.images[3]} alt='A poster of the letters over a floor plan' aspectRatio='4/3' sizes={HALF} />
      </figure>

      <Chapter id='impact' title='Impact & Reflection' more={<DeepDive items={project.accordionImpactData} />}>
        <Telling texts={project.impact} pictures={IN_IMPACT} named />
      </Chapter>
      <figure className='story-figure'>
        <Image src={project.images[6]} alt='The logo as metal signage' aspectRatio='natural' sizes={FULL} />
      </figure>

      {project.liveUrl && (
        <div className='story-end'>
          <PageButton href={project.liveUrl}>
            Download My Catalogue
            <DownloadIcon />
          </PageButton>
        </div>
      )}
    </article>
  );
}
