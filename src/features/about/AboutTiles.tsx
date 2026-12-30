import { useState } from 'react';
import { FIRST_PROJECT, type Project, type Tool } from './data';
import Intro from './Intro';
import Links from './Links';
import LogoWave from './LogoWave';
import Objects from './Objects';
import Palette from './Palette';
import Results from './Results';
import Toolbox from './Toolbox';
import Toronto from './Toronto';
import Typeface from './Typeface';
import Uptime from './Uptime';
import './about.css';

/** The order here is the reading and phone order. about.css places the tiles on wider pages. */
export default function AboutTiles() {
  // The project on show and the tool being pointed at: any tile can change them for the others.
  const [project, setProject] = useState<Project>(FIRST_PROJECT);
  const [tool, setTool] = useState<Tool | null>(null);

  return (
    <div className='about-grid'>
      <Intro onProject={setProject} />
      <Links />
      <Objects project={project} onProject={setProject} tool={tool} />
      <Palette project={project} onProject={setProject} tool={tool} />
      <Typeface />
      <Toolbox project={project} onProject={setProject} tool={tool} onTool={setTool} />
      <LogoWave />
      <Results />
      <Uptime />
      <Toronto />
    </div>
  );
}
