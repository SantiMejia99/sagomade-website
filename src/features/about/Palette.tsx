import { useState } from 'react';
import { projects, type Project, type Tool } from './data';
import { moveFocus, pointing } from './hooks';
import Tile from './Tile';

type PaletteProps = { project: Project; onProject: (project: Project) => void; tool: Tool | null };

export default function Palette({ project, onProject, tool }: PaletteProps) {
  const [copied, setCopied] = useState<Project | null>(null);

  // Any tile can move on to another project, and then "Copied" is over.
  if (copied && copied !== project) setCopied(null);

  const copy = (p: Project) => {
    onProject(p);
    navigator.clipboard?.writeText(p.colour).then(
      () => setCopied(p),
      () => {} // not allowed here: the colour stays readable in the note
    );
  };

  return (
    <Tile area='palette' title='Colours I used' note={copied === project ? 'Copied' : project.colour}>
      <div
        className='about-strips'
        role='group'
        aria-label='Colours'
        onKeyDown={moveFocus}
        {...pointing(n => onProject(projects[n]))}
      >
        {projects.map((p, n) => (
          <button
            key={p.id}
            type='button'
            aria-label={`Copy ${p.colour}, ${p.title}`}
            tabIndex={p === project ? 0 : -1}
            data-n={n}
            data-at={p === project || undefined}
            data-dimmed={(tool && !tool.projects.includes(p)) || undefined}
            style={{ background: p.colour }}
            onFocus={() => onProject(p)}
            onClick={() => copy(p)}
          />
        ))}
      </div>
      <span className='sr-only' role='status'>
        {copied === project && `Copied ${project.colour}`}
      </span>
    </Tile>
  );
}
