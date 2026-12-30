import { memo } from 'react';
import { links } from './data';
import Tile from './Tile';

export default memo(function Links() {
  return (
    <Tile area='links' title='Find me online'>
      <ul>
        {links.map(({ label, href }) => (
          <li key={label}>
            <a href={href} target='_blank' rel='noopener noreferrer'>
              {label}
              <span aria-hidden>↗</span>
            </a>
          </li>
        ))}
      </ul>
    </Tile>
  );
});
