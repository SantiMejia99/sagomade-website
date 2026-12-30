import { memo, useEffect, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useInView } from '@/components/playground/use-in-view';
import { keyTarget, usePicked, useRunning, useSize } from './hooks';
import Square, { Dots } from './Square';
import Tile from './Tile';
import { askWeather, type Weather } from './weather';

const HOURS = 24;

const inToronto = (options: Intl.DateTimeFormatOptions) =>
  new Date().toLocaleTimeString('en-US', { timeZone: 'America/Toronto', ...options });
const clock = () => inToronto({ hour: 'numeric', minute: '2-digit' });
const hourName = (h: number) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
const degrees = (n: number) => `${n < 0 ? '−' : ''}${Math.abs(n)}°`;

/** Today in Toronto, hour by hour. Solid has been, striped is still to come. Without the weather it is a clock. */
export default memo(function Toronto() {
  const [ref, { w, h }] = useSize<HTMLDivElement>();
  const near = useInView(ref, '300px');
  const [at, setAt, letGo] = usePicked<number>(ref);

  const [time, setTime] = useState(clock);
  useEffect(() => {
    if (!near) return;
    setTime(clock());
    const timer = setInterval(() => setTime(clock()), 1000);
    return () => clearInterval(timer);
  }, [near]);

  const [weather, setWeather] = useState<Weather | null>(null);
  useEffect(() => {
    if (near) void askWeather().then(setWeather);
  }, [near]);

  const target = weather ? (at === null ? weather.now : Math.round(weather.hours[at])) : 0;
  const shown = useRunning(target, 250);
  const hour = Number(inToronto({ hour: '2-digit', hourCycle: 'h23' }));
  const note = !weather ? 'Local time' : at === null ? `${time}, ${weather.sky}` : `${hourName(at)} today`;

  const cell = Math.floor(w / HOURS);
  const rows = cell ? Math.max(3, Math.floor(h / cell)) : 0;

  const pick = (e: PointerEvent) => {
    if (!weather || !cell) return;
    const x = e.clientX - ref.current!.getBoundingClientRect().left;
    setAt(Math.max(0, Math.min(HOURS - 1, Math.floor(x / cell))));
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const to = keyTarget(e, at ?? hour, HOURS);
    if (to !== undefined) setAt(Math.max(0, Math.min(HOURS - 1, to)));
  };

  return (
    <Tile area='toronto' title='Toronto' note={note}>
      <strong className='about-big'>{weather ? degrees(shown) : time.replace(/\s.*/, '')}</strong>
      <div
        ref={ref}
        className='about-fill about-hours'
        {...(weather && {
          tabIndex: 0,
          role: 'slider',
          'aria-label': 'Temperature today',
          'aria-valuemin': 0,
          'aria-valuemax': HOURS - 1,
          'aria-valuenow': at ?? hour,
          'aria-valuetext': at === null ? `Now, ${degrees(weather.now)}` : `${hourName(at)}, ${degrees(target)}`,
        })}
        onKeyDown={weather ? onKeyDown : undefined}
        onPointerDown={pick}
        onPointerMove={pick}
        {...letGo}
      >
        <Dots cell={cell} columns={HOURS} rows={rows} />
        {weather && <Bars hours={weather.hours} hour={hour} at={at} cell={cell} rows={rows} />}
      </div>
    </Tile>
  );
});

type BarsProps = { hours: number[]; hour: number; at: number | null; cell: number; rows: number };

function Bars({ hours, hour, at, cell, rows }: BarsProps) {
  const low = Math.min(...hours);
  const range = Math.max(1, Math.max(...hours) - low);
  return hours.flatMap((degrees, x) => {
    const tall = 1 + Math.round(((degrees - low) / range) * (rows - 1));
    return Array.from({ length: tall }, (_, y) => (
      <Square
        key={`${x}-${y}`}
        striped={x > hour}
        dimmed={at !== null && at !== x}
        style={{ width: cell - 2, height: cell - 2, left: x * cell, bottom: y * cell }}
      />
    ));
  });
}
