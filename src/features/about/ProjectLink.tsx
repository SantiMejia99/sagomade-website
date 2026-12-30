import type { Ref } from 'react';
import { Link, type LinkProps } from 'react-router-dom';

type ProjectLinkProps = Omit<LinkProps, 'id' | 'to' | 'onClick'> & { id: number; ref?: Ref<HTMLAnchorElement> };

/** A link to a project. */
export default function ProjectLink({ id, ...props }: ProjectLinkProps) {
  return <Link {...props} to={`/projects/${id}`} />;
}
