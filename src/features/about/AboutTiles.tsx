import { useEffect, useRef, useState } from 'react';
import { FIRST_PROJECT, type Project, type Tool } from './data';
import Arcade from './Arcade';
import Build from './Build';
import { products, type Product } from './builds';
import Commits from './Commits';
import Intro from './Intro';
import Links from './Links';
import LogoWave from './LogoWave';
import Objects from './Objects';
import Palette from './Palette';
import Results from './Results';
import StackGame from './StackGame';
import Toolbox from './Toolbox';
import Toronto from './Toronto';
import Typeface from './Typeface';
import Uptime from './Uptime';
import './about.css';

/** The order here is the reading and phone order. about.css places the tiles on wider pages. */
export default function AboutTiles() {
  // The project on show and the tool being pointed at: any tile can change them for the others.
  const [project, setProject] = useState<Project>(FIRST_PROJECT);
  const [product, setProduct] = useState<Product>(products[0]);
  const [tool, setTool] = useState<Tool | null>(null);

  // The frame around what has the focus is for the Tab key. It goes when the mouse comes or a widget gets its first key.
  const grid = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Tab') grid.current?.toggleAttribute('data-tabbed', true);
      else if (!['Shift', 'Enter'].includes(e.key)) grid.current?.toggleAttribute('data-tabbed', false);
    };
    const point = () => grid.current?.toggleAttribute('data-tabbed', false);
    window.addEventListener('keydown', key, true);
    window.addEventListener('pointerdown', point, true);
    return () => {
      window.removeEventListener('keydown', key, true);
      window.removeEventListener('pointerdown', point, true);
    };
  }, []);

  return (
    <div ref={grid} className='about-grid'>
      <Intro onProject={setProject} onProduct={setProduct} />
      <Arcade product={product} onProduct={setProduct} />
      <Links />
      <Build />
      <Typeface />
      <StackGame />
      <Commits product={product} />
      <Objects project={project} onProject={setProject} tool={tool} />
      <Toolbox project={project} onProject={setProject} tool={tool} onTool={setTool} />
      <Results />
      <Palette project={project} onProject={setProject} tool={tool} />
      <Toronto />
      <LogoWave />
      <Uptime />
    </div>
  );
}
