export type Weather = { now: number; sky: string; hours: number[] };

// Open-Meteo needs no key. The address holds the city's coordinates and nothing about the visitor.
const FORECAST =
  'https://api.open-meteo.com/v1/forecast?latitude=43.65&longitude=-79.38&current=temperature_2m,weather_code' +
  '&hourly=temperature_2m&timezone=America/Toronto&forecast_days=1';

/** The highest weather code of each kind of sky. */
const SKIES: [number, string][] = [
  [0, 'clear'],
  [2, 'some cloud'],
  [3, 'cloudy'],
  [48, 'fog'],
  [57, 'drizzle'],
  [67, 'rain'],
  [77, 'snow'],
  [82, 'showers'],
  [86, 'snow'],
  [99, 'storm'],
];

async function load(): Promise<Weather | null> {
  try {
    const answer = await fetch(FORECAST);
    if (!answer.ok) return null;
    const { current, hourly } = await answer.json();
    const now = Math.round(current.temperature_2m);
    const hours = hourly.temperature_2m.slice(0, 24).map(Number);
    if (hours.length < 24 || ![now, ...hours].every(Number.isFinite)) return null;
    return { now, hours, sky: SKIES.find(([code]) => current.weather_code <= code)?.[1] ?? 'clear' };
  } catch {
    return null;
  }
}

let asked: Promise<Weather | null> | undefined;

/** Asks once per page load. Null when there is no usable answer. */
export const askWeather = () => (asked ??= load());
