import { useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { useInView } from '@/components/playground/use-in-view';
import { useSeen } from '../hooks';
import { tie } from '../tie';

/** `idle` never stops; `act` is played once more on top of it whenever the sign is pointed at. */
type Part = { d: string; idle: string; act: string };
type Problem = { name: string; label: string; text: string; box: string; parts: Part[]; back?: ReactNode };

const part = (name: string, d: string): Part => ({ d, idle: `ei-idle-${name}`, act: `ei-act-${name}` });

/** The four steps of the stairs, from the right: where each starts, how wide it is and where its top is. */
const STAIRS = [
  [0, 11.92, 39.96],
  [11.92, 12.82, 27.7],
  [24.74, 14.69, 15.45],
  [39.43, 16.89, 0],
];

const PROBLEMS: Problem[] = [
  {
    name: 'shards',
    label: 'Incohesive Identity',
    text: 'Current fonts are inconsistent and diluted.',
    box: '0 0 54.1124 55.6062',
    parts: [
      part('shard-1', 'M17.9506 0L36.0316 18.5975L54.1124 37.1949V0H17.9506Z'),
      part('shard-2', 'M18.2158 36.9221L36.0316 55.2469V18.5975H0.400222L18.2158 36.9221Z'),
      part('shard-3', 'M0 37.1051V55.6062H17.9873L8.99366 46.3556L0 37.1051Z'),
    ],
  },
  {
    name: 'scales',
    label: 'Technical Constraint',
    text: 'Needed fine-line precision that remained legible at multiple scales.',
    box: '13.8 13.1 50.3 51.8',
    parts: [
      part(
        'scale-1',
        'M39.0799 39.0821H38.9201C25.0097 39.0821 13.8175 27.5874 13.8175 13.3011V13.1368H38.9201H64.0227V13.3011C64.1826 27.4232 52.9903 39.0821 39.0799 39.0821Z'
      ),
      part(
        'scale-2',
        'M39.0799 64.8632H13.8175V64.699C13.8175 50.5768 25.0097 38.9179 38.9201 38.9179C52.8304 38.9179 64.0227 50.4126 64.0227 64.699V64.8632H39.0799Z'
      ),
    ],
  },
  {
    name: 'wheel',
    label: 'Expression & Function',
    text: 'Capturing the studio’s expressive architectural gestures.',
    box: '0 0 58.3089 56.733',
    parts: [
      part(
        'wheel',
        'M29.1544 0C13.0529 0 0 12.7001 0 28.3665C0 44.0329 13.0529 56.733 29.1544 56.733C45.256 56.733 58.3089 44.0327 58.3089 28.3665C58.3089 12.7002 45.256 0 29.1544 0ZM44.8641 43.5054L28.9632 28.6885L34.2009 49.4948H23.3433L28.581 28.6885L12.6801 43.5054L7.25126 34.3561L28.3899 28.3666L7.25126 22.3772L12.6801 13.2277L28.581 28.0447L23.3433 7.23829H34.2009L28.9632 28.0447L44.8641 13.2277L50.2929 22.3772L29.1543 28.3666L50.2929 34.3561L44.8641 43.5054Z'
      ),
    ],
  },
  {
    name: 'eye',
    label: 'Lost in Digital Media',
    text: 'Hand-drawn expression wasn’t translating to print or web.',
    box: '0 0 56.8887 54.8349',
    back: (
      <path d='M28.4443 0C12.7348 0 0 12.2752 0 27.4175C0 42.5597 12.7348 54.8349 28.4443 54.8349C44.1538 54.8349 56.8887 42.5599 56.8887 27.4175C56.8887 12.275 44.1536 0 28.4443 0ZM28.4443 35.4417C20.4964 35.4417 13.7927 31.8958 11.7034 27.0496C13.7929 22.2035 20.4966 18.6574 28.4443 18.6574C36.392 18.6574 43.096 22.2034 45.1852 27.0496C43.0959 31.8956 36.392 35.4417 28.4443 35.4417Z' />
    ),
    parts: [
      part(
        'pupil',
        'M28.4443 32.6157C31.4227 32.6157 33.8372 30.2884 33.8372 27.4175C33.8372 24.5466 31.4227 22.2192 28.4443 22.2192C25.4659 22.2192 23.0514 24.5466 23.0514 27.4175C23.0514 30.2884 25.4659 32.6157 28.4443 32.6157Z'
      ),
    ],
  },
  {
    name: 'arrow',
    label: 'Integration Requirement',
    text: 'Typeface had to align with the forthcoming brand redesign.',
    box: '0 0 49.5763 49.5763',
    parts: [
      part(
        'arrow',
        'M33.0953 0H0V16.4809H21.4416L0 37.9226L11.6537 49.5763L33.0953 28.1346V49.5763H49.5763V16.4809V0H33.0953Z'
      ),
    ],
  },
  {
    name: 'stairs',
    label: 'Scalability Across Applications',
    text: 'Ensure the typeface worked seamlessly across all media.',
    box: '0 0 56.321 55.4074',
    parts: STAIRS.map(([x, w, y]) => part('step', `M${x} ${y}h${w + 0.15}V55.4074h-${w + 0.15}Z`)),
  },
];

/** The six problems. Every sign keeps moving in its own way, and does something more when it is pointed at. */
export default function Problems() {
  const list = useRef<HTMLUListElement>(null);
  const [plays, setPlays] = useState<number[]>(() => PROBLEMS.map(() => 0));
  const seen = useSeen(list);
  const near = useRef<HTMLDivElement>(null);
  const alive = useInView(near, '0px');

  /** The eye looks at whoever points at it. */
  const look = (e: PointerEvent<HTMLElement>) => {
    const sign = e.currentTarget.querySelector('svg')!;
    const box = sign.getBoundingClientRect();
    const x = e.clientX - box.left - box.width / 2;
    const y = e.clientY - box.top - box.height / 2;
    const far = Math.hypot(x, y) || 1;
    const reach = Math.min(1, far / 60);
    sign.style.setProperty('--look-x', `${(x / far) * reach * 9}px`);
    sign.style.setProperty('--look-y', `${(y / far) * reach * 2.4}px`);
  };

  return (
    <div ref={near}>
      <ul ref={list} className='ei-problems' data-seen={seen || undefined} data-alive={alive || undefined}>
        {PROBLEMS.map(({ name, label, text, box, parts, back }, i) => (
          <li
            key={name}
            style={{ '--at': i } as CSSProperties}
            onPointerEnter={() => setPlays(all => all.map((n, at) => (at === i ? n + 1 : n)))}
            onPointerMove={name === 'eye' ? look : undefined}
          >
            <svg className={`ei-sign ei-sign-${name}`} viewBox={box} fill='#fff' aria-hidden='true'>
              {back}
              {parts.map(({ d, idle, act }, n) => (
                <g key={d} className='ei-idle' style={{ animationName: idle, '--n': n } as CSSProperties}>
                  {/* a new one plays from the start */}
                  <path key={plays[i]} d={d} style={{ animationName: plays[i] ? act : undefined }} />
                </g>
              ))}
            </svg>
            <h3>{tie(label)}</h3>
            <p>{tie(text)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
