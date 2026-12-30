import { Fragment } from 'react';
import { kinds, projectById, type Project } from './data';
import ProjectLink from './ProjectLink';
import Tile from './Tile';

/** Every kind of work in the sentence calls up its project. */
export default function Intro({ onProject }: { onProject: (project: Project) => void }) {
  const last = kinds.length - 1;
  return (
    <Tile area='intro'>
      <h1>Santiago Mejia</h1>
      <p>
        Designer in Toronto. I make{' '}
        {kinds.map(({ word, id }, i) => {
          const show = () => onProject(projectById(id));
          return (
            <Fragment key={word}>
              {i === last && ' and '}
              <ProjectLink id={id} onPointerEnter={show} onFocus={show}>
                {word}
              </ProjectLink>
              {i < last - 1 && ', '}
              {i === last && '.'}
            </Fragment>
          );
        })}
      </p>
    </Tile>
  );
}
