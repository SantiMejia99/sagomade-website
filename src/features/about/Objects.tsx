import { useEffect, useRef, useState } from 'react';
import { useInView } from '@/components/playground/use-in-view';
import { projects, type Project, type Tool } from './data';
import { moveFocus, pointing, prefersStill } from './hooks';
import ProjectLink from './ProjectLink';
import Tile from './Tile';

/** How long a project stays selected before its video loads, so that sweeping past it doesn't. */
const SETTLE_MS = 150;

type ObjectsProps = { project: Project; onProject: (project: Project) => void; tool: Tool | null };

/** One project at a time, moving. */
export default function Objects({ project, onProject, tool }: ObjectsProps) {
  const stage = useRef<HTMLAnchorElement>(null);
  const inView = useInView(stage, '0px');

  // All the still pictures together are 93 KB. Having them ready lets the next one show at once.
  useEffect(() => {
    if (inView) projects.forEach(p => (new Image().src = p.media.poster));
  }, [inView]);

  return (
    <Tile
      area='objects'
      title='Things I made'
      note={
        <>
          <b>{project.title}</b> {project.year}
        </>
      }
    >
      <ProjectLink ref={stage} id={project.id} className='about-stage' aria-label={`Open ${project.title}`}>
        <Clip key={project.id} media={project.media} inView={inView} />
      </ProjectLink>
      <div
        className='about-ticks'
        role='group'
        aria-label='Projects'
        onKeyDown={moveFocus}
        {...pointing(n => onProject(projects[n]))}
      >
        {projects.map((p, n) => (
          <button
            key={p.id}
            type='button'
            aria-label={p.title}
            aria-pressed={p === project}
            tabIndex={p === project ? 0 : -1}
            data-n={n}
            data-dimmed={(tool && !tool.projects.includes(p)) || undefined}
            onFocus={() => onProject(p)}
            onClick={() => onProject(p)}
          >
            <i />
          </button>
        ))}
      </div>
    </Tile>
  );
}

/** Its still picture, then its video once it has stayed for a moment. Plays only in view, and never with reduced motion. */
function Clip({ media, inView }: { media: Project['media']; inView: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    if (settled || !inView || prefersStill()) return;
    const timer = setTimeout(() => setSettled(true), SETTLE_MS);
    return () => clearTimeout(timer);
  }, [settled, inView]);

  useEffect(() => {
    if (!settled) return;
    // A refusal (autoplay policy, or a pause that comes first) leaves the still picture.
    if (inView) video.current!.play().catch(() => {});
    else video.current!.pause();
  }, [settled, inView]);

  return (
    <video ref={video} poster={media.poster} loop muted playsInline preload='none' disablePictureInPicture aria-hidden>
      {settled && (
        <>
          <source src={media.webm} type='video/webm' />
          <source src={media.mp4} type='video/mp4' />
        </>
      )}
    </video>
  );
}
