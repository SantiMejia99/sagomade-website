import '../story.css';
import './glyph.css';
import './problems.css';
import './espacio-ideal.css';
import './solution.css';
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
import Impact from './Impact';
import Insights from './Insights';
import { IN_DEEP_DIVES, IN_SOLUTION } from './pictures';
import Problems from './Problems';
import Specimen from './Specimen';
import Timeline from './Timeline';
import Vision from './Vision';

const LARGE = '(min-width: 1500px) 960px, (min-width: 900px) 66vw, 100vw';
const SMALL = '(min-width: 1500px) 480px, (min-width: 900px) 33vw, 100vw';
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
  const [signature, hand, scale] = project.solution;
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

      <Chapter id='vision' title='The Vision' more={<DeepDive items={project.accordionContextData} />} />
      <div className='story-figure'>
        <Vision texts={vision} />
      </div>

      <Chapter id='problem' title='Problem' />
      <figure className='story-figure'>
        <Problems />
      </figure>

      <Chapter id='research' title='Research & Insights' more={<DeepDive items={project.accordionResearchData} />} />
      <div className='story-figure'>
        <Insights texts={project.research} />
      </div>
      <figure className='story-figure'>
        <Board />
      </figure>

      <Chapter id='process' title='Process' />
      <figure className='story-figure'>
        <Timeline />
      </figure>
      {/* the proofs the last months were about */}
      <figure className='story-figure'>
        <Image
          src={project.images[3]}
          alt='A poster of the letters over a floor plan'
          aspectRatio='16/9'
          sizes={FULL}
        />
      </figure>

      <Chapter id='solution' title='Solution' more={<DeepDive items={project.accordionSolutionData} />} />
      <div className='story-figure'>
        <Alphabet>
          <Telling texts={[signature]} pictures={IN_SOLUTION} named />
        </Alphabet>
      </div>
      <div className='story-figure'>
        <div className='so so-over'>
          <Telling texts={[hand]} pictures={IN_SOLUTION} named />
          <Specimen />
        </div>
      </div>
      <div className='story-figure'>
        <div className='so so-scales'>
          <Telling texts={[scale]} pictures={IN_SOLUTION} named />
          <figure>
            <Image src={project.images[6]} alt='The logo as metal signage' aspectRatio='4/3' sizes={LARGE} />
          </figure>
          <figure>
            <Image src={project.images[0]} alt='The studio’s letterhead' aspectRatio='1/1' sizes={SMALL} />
          </figure>
        </div>
      </div>

      <Impact texts={project.impact} more={<DeepDive items={project.accordionImpactData} />} />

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
