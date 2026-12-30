import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { House, Mail, Search, User, X } from 'lucide-react';
import { PAGES, PROJECTS, searchPages, type Page } from './pages';
import './search.css';

const ICONS: Record<string, typeof House> = { '/': House, '/contact': Mail };

export type SearchProps = {
  /** The address of the page on screen. */
  path: string;
  /** The other open pages, the last one used first. */
  open: readonly string[];
  onChoose: (path: string) => void;
  onDismiss: () => void;
};

/** Search for projects and pages. Focus stays in the field; the arrow keys move through the results. */
export default function SearchPanel({ path, open, onChoose, onDismiss }: SearchProps) {
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const reduced = useReducedMotion();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const baseId = useId();
  const typed = query.trim();

  const groups = useMemo<{ label: string; items: Page[] }[]>(() => {
    if (typed) return [{ label: 'Results', items: searchPages(typed) }].filter(g => g.items.length > 0);
    const all = [...PAGES, ...PROJECTS];
    const isClosed = (page: Page) => !open.includes(page.path);
    return [
      { label: 'Open', items: open.flatMap(p => all.find(page => page.path === p) ?? []) },
      { label: 'Pages', items: PAGES.filter(isClosed) },
      { label: 'Projects', items: PROJECTS.filter(isClosed) },
    ].filter(g => g.items.length > 0);
  }, [typed, open]);

  const items = groups.flatMap(g => g.items);
  const current = Math.min(index, items.length - 1);
  const optionId = (i: number) => `${baseId}-${i}`;

  useEffect(() => inputRef.current?.focus(), []);

  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }, [current, query]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    const last = items.length - 1;
    if (e.key === 'ArrowDown') setIndex(current >= last ? 0 : current + 1);
    else if (e.key === 'ArrowUp') setIndex(current <= 0 ? last : current - 1);
    else if (e.key === 'Enter') {
      if (items[current]) onChoose(items[current].path);
    } else if (e.key === 'Escape') onDismiss();
    else if (e.key !== 'Tab') return; // Tab has nowhere else to go while search is open
    e.preventDefault();
    e.stopPropagation();
  };

  let i = -1;
  return (
    <div className='shell-search' onPointerDown={e => e.target === e.currentTarget && onDismiss()}>
      <motion.div
        role='dialog'
        aria-modal='true'
        aria-label='Search'
        className='shell-panel'
        initial={reduced ? false : { opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.14, ease: 'easeOut' }}
        onKeyDown={onKeyDown}
        // A press beside the field must not take focus away from it, or the keys would stop working.
        onMouseDown={e => e.target !== inputRef.current && e.preventDefault()}
      >
        <div className='shell-field'>
          <Search aria-hidden />
          <input
            ref={inputRef}
            role='combobox'
            aria-label='Search projects and pages'
            aria-expanded='true'
            aria-controls={`${baseId}-list`}
            aria-activedescendant={items.length ? optionId(current) : undefined}
            aria-autocomplete='list'
            autoComplete='off'
            spellCheck={false}
            placeholder='Search projects'
            value={query}
            onChange={e => {
              setQuery(e.target.value);
              setIndex(0);
            }}
          />
          <button type='button' className='shell-btn' tabIndex={-1} aria-label='Close search' onClick={onDismiss}>
            <X aria-hidden />
          </button>
        </div>
        <div ref={listRef} id={`${baseId}-list`} role='listbox' aria-label='Results' className='shell-results'>
          {groups.map(group => (
            <div key={group.label} role='group' aria-label={group.label}>
              <div className='shell-group' aria-hidden>
                {group.label}
              </div>
              {group.items.map(item => {
                i += 1;
                const at = i;
                const Icon = ICONS[item.path] ?? User;
                return (
                  <div
                    key={item.path}
                    id={optionId(at)}
                    role='option'
                    aria-selected={at === current}
                    className='shell-option'
                    onPointerMove={() => at !== current && setIndex(at)}
                    onClick={() => onChoose(item.path)}
                  >
                    <span className='shell-option-icon'>
                      {item.thumb ? <img src={item.thumb} alt='' /> : <Icon aria-hidden />}
                    </span>
                    <span className='shell-option-title'>{item.title}</span>
                    <span className='shell-option-meta'>{item.path === path ? 'On screen' : item.meta}</span>
                  </div>
                );
              })}
            </div>
          ))}
          {items.length === 0 && <p className='shell-empty'>Nothing matches “{typed}”.</p>}
        </div>
        <div className='sr-only' role='status'>
          {typed ? `${items.length} ${items.length === 1 ? 'result' : 'results'}` : ''}
        </div>
      </motion.div>
    </div>
  );
}
