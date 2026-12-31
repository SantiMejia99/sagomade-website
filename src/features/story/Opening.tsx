import './opening.css';
import { Image } from '@/components/ui/image';
import type { StoryProject } from './types';
import { tie } from './tie';

/** The first screen of a story, on the grid of its chapters: the title and what kind of work it is, beside the whole picture. */
export default function Opening({ project }: { project: StoryProject }) {
  const { title, subtitle, year, category, images, heroImage } = project;
  return (
    <header className='story-opening'>
      <h1>{tie(title)}</h1>
      <ul>
        {[subtitle, year, category].map(fact => (
          <li key={fact}>{fact}</li>
        ))}
      </ul>
      {heroImage !== undefined && (
        <Image
          src={images[heroImage]}
          alt={`${title} hero image`}
          aspectRatio='natural'
          sizes='(min-width: 900px) 62vw, 92vw'
          loading='eager'
          fetchPriority='high'
        />
      )}
    </header>
  );
}
