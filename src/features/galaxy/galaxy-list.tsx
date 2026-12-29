import { Link } from 'react-router-dom';
import { DRAFT_CATEGORIES, galaxyProjects, pad2 } from './categories';

/** Every project as ordinary links, sorted by category. Always in the page; the galaxy is a picture of this. */
export default function GalaxyList({ onFocusProject }: { onFocusProject?: (index: number) => void }) {
  return (
    <>
      <h1>Projects</h1>
      {DRAFT_CATEGORIES.map((category, c) => (
        <section key={category.id} aria-labelledby={`gx-${category.id}`}>
          <h2 id={`gx-${category.id}`}>{category.name}</h2>
          <ul>
            {galaxyProjects.map((p, i) =>
              p.category === c ? (
                <li key={p.id}>
                  <Link to={`/projects/${p.id}`} onFocus={() => onFocusProject?.(i)}>
                    <span className='gx-dim' aria-hidden='true'>
                      {pad2(p.id)}
                    </span>
                    <span>{p.title}</span>
                    <span className='gx-dim'>{p.year}</span>
                  </Link>
                </li>
              ) : null
            )}
          </ul>
        </section>
      ))}
    </>
  );
}
