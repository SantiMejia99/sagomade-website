import { memo } from 'react';
import { allCommits, commitsIn, products, type Product } from './builds';
import { pointing, usePicked, useRunning, useSize } from './hooks';
import Square, { Dots } from './Square';
import Tile from './Tile';

const HOURS = 24;
const LABELS = 22;
const totals = Array.from({ length: HOURS }, (_, h) => products.reduce((a, p) => a + p.hours[h], 0));
const MOST = Math.max(...totals);
const hourName = (h: number) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
const hourNow = () =>
  Number(new Date().toLocaleTimeString('en-US', { timeZone: 'America/Toronto', hour: '2-digit', hourCycle: 'h23' }));

/** Every commit by the hour it was made. The product on show is solid; the column of this very hour breathes. */
export default memo(function Commits({ product }: { product: Product }) {
  const [ref, { w, h }] = useSize<HTMLDivElement>();
  const [at, setAt, letGo] = usePicked<number>(ref);
  // The squares are as wide as an hour. How many commits one stands for is what makes the chart fill its height.
  const cell = w / HOURS;
  const rows = cell ? Math.max(4, Math.floor((h - LABELS) / cell)) : 0;
  const each = rows ? Math.ceil(MOST / rows) : 1;
  const shown = useRunning(at === null ? commitsIn(product) : totals[at]);
  const now = hourNow();
  return (
    <Tile
      area='commits'
      title='When I build'
      note={`${allCommits} commits by the hour. A square is ${each === 1 ? 'one' : each}.`}
    >
      <div className='about-split'>
        <div className='about-read'>
          <strong className='about-big'>{shown}</strong>
          <p>{at === null ? product.name : `around ${hourName(at)}`}</p>
        </div>
        <div
          ref={ref}
          className='about-field'
          role='img'
          aria-label={`Commits by hour. ${product.name}: ${commitsIn(product)}.`}
          {...pointing(setAt)}
          {...letGo}
        >
          {rows > 0 &&
            totals.map((total, x) => (
              <div
                key={x}
                data-n={x}
                className='about-hour'
                data-now={x === now || undefined}
                style={{ left: x * cell, width: cell, height: rows * cell, bottom: LABELS }}
              >
                <Dots cell={cell} columns={1} rows={rows} />
                {Array.from({ length: Math.ceil(total / each) }, (_, y) => (
                  <Square
                    key={y}
                    striped={y >= (product.hours[x] ? Math.max(1, Math.round(product.hours[x] / each)) : 0)}
                    dimmed={at !== null && at !== x}
                    style={{
                      width: cell - Math.max(2, cell * 0.12),
                      height: cell - Math.max(2, cell * 0.12),
                      left: 0,
                      bottom: y * cell,
                      transitionDelay: `${(x + y) * 9}ms`,
                    }}
                  />
                ))}
              </div>
            ))}
          {[0, 6, 12, 18].map(x => (
            <small key={x} data-at={x === at || undefined} style={{ left: x * cell }}>
              {hourName(x)}
            </small>
          ))}
        </div>
      </div>
    </Tile>
  );
});
