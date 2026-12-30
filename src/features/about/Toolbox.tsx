import { useState } from 'react';
import { projects, tools, type Project, type Tool } from './data';
import { moveFocus, pointing } from './hooks';
import ProjectLink from './ProjectLink';
import Square from './Square';
import Tile from './Tile';

type ToolboxProps = {
  project: Project;
  onProject: (project: Project) => void;
  tool: Tool | null;
  onTool: (tool: Tool | null) => void;
};

export default function Toolbox({ project, onProject, tool, onTool }: ToolboxProps) {
  return (
    <Tile
      area='tools'
      title='Toolbox'
      note={
        tool ? (
          <>
            <b>{tool.name}</b>{' '}
            {tool.projects.includes(project) ? project.title : `${tool.projects.length} of ${projects.length} projects`}
          </>
        ) : (
          'A square is a project. Point at one to call it up.'
        )
      }
    >
      <div className='about-rows' onPointerLeave={() => onTool(null)}>
        {tools.map(t => (
          <Row
            key={t.name}
            tool={t}
            project={project}
            active={tool === t}
            dimmed={tool !== null && tool !== t}
            onTool={onTool}
            onProject={onProject}
          />
        ))}
      </div>
    </Tile>
  );
}

type RowProps = Omit<ToolboxProps, 'tool'> & { tool: Tool; active: boolean; dimmed: boolean };

/** One square per project, always from the left. */
function Row({ tool, project, active, dimmed, onProject, onTool }: RowProps) {
  const [stop, setStop] = useState(0);
  return (
    <div
      role='group'
      aria-label={tool.name}
      data-dimmed={dimmed || undefined}
      onPointerEnter={() => onTool(tool)}
      onKeyDown={moveFocus}
      {...pointing(n => onProject(tool.projects[n]))}
    >
      <span>{tool.name}</span>
      <span className='about-projects'>
        {projects.map((_, n) => {
          const p: Project | undefined = tool.projects[n];
          if (!p)
            return (
              <span key={n}>
                <Square empty />
              </span>
            );
          return (
            <ProjectLink
              key={n}
              id={p.id}
              aria-label={`${tool.name}: ${p.title}`}
              tabIndex={n === stop ? 0 : -1}
              data-n={n}
              onFocus={() => {
                setStop(n);
                onTool(tool);
                onProject(p);
              }}
              onBlur={() => onTool(null)}
            >
              <Square striped={active && p !== project} />
            </ProjectLink>
          );
        })}
      </span>
      <span>{tool.projects.length}</span>
    </div>
  );
}
