import { Link } from 'react-router-dom';
import { galaxyProjects, pad2 } from './projects';

/** Every project as ordinary links. Always in the page; the canvas is a picture of this. */
export default function GalaxyList({ onFocusProject }: { onFocusProject?: (index: number) => void }) {
  return (
    <>
      <h1>Projects</h1>
      <ul>
        {galaxyProjects.map((p, i) => (
          <li key={p.id}>
            <Link to={`/projects/${p.id}`} onFocus={() => onFocusProject?.(i)}>
              <span className='gx-dim' aria-hidden='true'>
                {pad2(p.id)}
              </span>
              <span>{p.title}</span>
              <span className='gx-dim'>{p.year}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
