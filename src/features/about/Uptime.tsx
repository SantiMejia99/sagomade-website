import { memo, useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { hoursIn, longDate, sessions, totalHours, views, type Group, type Session, type View } from './data';
import { keyTarget, pointing, usePicked, useRunning, useSize } from './hooks';
import Square, { Dots } from './Square';
import Tile from './Tile';

const VIEWS = Object.keys(views) as View[];
/** Room for the labels under the squares. */
const LABELS = 24;

/** As many squares side by side in a group as makes the squares largest: the chart fills whatever box it gets. */
function fit(groups: Group[], w: number, h: number) {
  const most = Math.max(...groups.map(g => g.list.length));
  let best = { columns: 1, rows: most, cell: 0 };
  for (let columns = 1; columns <= 12; columns++) {
    const rows = Math.ceil(most / columns);
    const cell = Math.min(w / (groups.length * columns + (groups.length - 1) * 0.6), h / rows);
    if (cell > best.cell) best = { columns, rows, cell };
  }
  return { ...best, cell: Math.max(3, best.cell), rows: Math.max(best.rows, Math.floor(h / Math.max(3, best.cell))) };
}

/** Every session is one square. The same squares file themselves by month, weekday or length. */
export default memo(function Uptime() {
  const [view, setView] = useState<View>('Month');
  const [ref, { w, h }] = useSize<HTMLDivElement>();
  const [at, setAt, letGo] = usePicked<Session>(ref);
  const groups = views[view];
  // The squares travel when they are filed another way. When the window changes they just follow it.
  const [filing, setFiling] = useState(false);
  useEffect(() => {
    if (!filing) return;
    const timer = setTimeout(() => setFiling(false), 1100);
    return () => clearTimeout(timer);
  }, [filing, view]);

  const { columns, rows, cell } = useMemo(() => fit(groups, w, h - LABELS), [groups, w, h]);
  const step = (w - columns * cell) / (groups.length - 1);
  // A label needs this much room; without it only every second or third shows.
  const every = Math.max(1, Math.ceil(36 / (step || 36)));

  const places = useMemo(() => {
    const map = new Map<Session, { x: number; y: number; group: number }>();
    groups.forEach((g, n) =>
      g.list.forEach((s, k) =>
        map.set(s, { x: n * step + (k % columns) * cell, y: Math.floor(k / columns) * cell, group: n })
      )
    );
    return map;
  }, [groups, step, columns, cell]);

  const mine = at ? places.get(at)!.group : undefined;
  const target = mine === undefined ? totalHours : hoursIn(groups[mine].list);
  const caption = mine === undefined ? `hours in ${sessions.length} sessions` : `hours, ${groups[mine].name}`;
  const hours = useRunning(target);

  // The keys go through the squares as they are filed now: group by group, from the bottom.
  const order = useMemo(() => groups.flatMap(g => g.list), [groups]);
  const index = at ? order.indexOf(at) : -1;
  const onKeyDown = (e: KeyboardEvent) => {
    const to = keyTarget(e, index, order.length);
    if (to === undefined) return;
    const last = order.length - 1;
    setAt(order[!at && to < 0 ? last : Math.max(0, Math.min(last, to))]);
  };

  return (
    <Tile area='uptime' title='Design Uptime' note='A square is a session. Solid ones ran four hours or more.'>
      <div className='about-views' role='group' aria-label='Arrange by'>
        {VIEWS.map(v => (
          <button
            key={v}
            type='button'
            aria-pressed={v === view}
            onClick={() => {
              setAt(null);
              setFiling(true);
              setView(v);
            }}
          >
            {v}
          </button>
        ))}
      </div>
      <div className='about-split'>
        <div className='about-read'>
          <strong className='about-big'>{hours}</strong>
          <p>{caption}</p>
          <p className='about-entry'>
            {at && (
              <>
                <b>
                  {longDate(at.date)}, {at.hours} h
                </b>{' '}
                {at.entry}
              </>
            )}
          </p>
        </div>
        <div
          ref={ref}
          className='about-field'
          data-filing={filing || undefined}
          tabIndex={0}
          role='slider'
          aria-label='Design sessions'
          aria-valuemin={0}
          aria-valuemax={order.length}
          aria-valuenow={index + 1}
          aria-valuetext={at ? `${longDate(at.date)}, ${at.hours} h. ${at.entry}` : `${totalHours} ${caption}`}
          onKeyDown={onKeyDown}
          {...pointing(n => setAt(sessions[n]))}
          {...letGo}
        >
          {w > 0 &&
            groups.map((g, n) => (
              <Dots key={g.name} cell={cell} columns={columns} rows={rows} left={n * step} bottom={LABELS} />
            ))}
          {w > 0 &&
            sessions.map((s, n) => {
              const { x, y, group } = places.get(s)!;
              return (
                <span
                  key={n}
                  data-n={n}
                  data-at={s === at || undefined}
                  data-dimmed={(mine !== undefined && mine !== group) || undefined}
                  style={{
                    width: cell,
                    height: cell,
                    paddingRight: Math.max(1.5, cell * 0.12),
                    paddingBottom: Math.max(1.5, cell * 0.12),
                    transform: `translate(${x}px, ${-y}px)`,
                    transitionDelay: filing ? `${group * 14}ms` : undefined,
                  }}
                >
                  <Square striped={s.hours < 4} />
                </span>
              );
            })}
          {groups.map((g, n) => (
            <small key={g.name} data-at={n === mine || undefined} style={{ left: n * step }}>
              {(n % every === 0 || n === mine) && g.label}
            </small>
          ))}
        </div>
      </div>
    </Tile>
  );
});
