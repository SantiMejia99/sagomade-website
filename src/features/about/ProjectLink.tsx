import type { MouseEvent, Ref } from 'react';
import { Link, useNavigate, type LinkProps } from 'react-router-dom';
import { colorMap } from '@/components/playground/grid-data';
import { transitionRef } from '@/components/transitionRef';

type ProjectLinkProps = Omit<LinkProps, 'id' | 'to' | 'onClick'> & { id: number; ref?: Ref<HTMLAnchorElement> };

/** A link to a project that opens through the page transition. Clicks meant for a new tab or window stay the browser's. */
export default function ProjectLink({ id, ...props }: ProjectLinkProps) {
  const navigate = useNavigate();
  const path = `/projects/${id}`;
  const onClick = (e: MouseEvent) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !transitionRef.current) return;
    e.preventDefault();
    transitionRef.current.navigate(() => navigate(path), colorMap[id]);
  };
  return <Link {...props} to={path} onClick={onClick} />;
}
