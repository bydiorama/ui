// Sparkline as a Paper component: a view of sparkline.tsx (ADR 0034), not distributed.
const COLOR = {
  light: {
    surface: 'var(--ui-bg-surface)',
    well: 'var(--ui-bg-sunken)',
    solid: [
      'var(--ui-data-cat-1-solid)',
      'var(--ui-data-cat-2-solid)',
      'var(--ui-data-cat-3-solid)',
      'var(--ui-data-cat-4-solid)',
      'var(--ui-data-cat-5-solid)',
      'var(--ui-data-cat-6-solid)',
      'var(--ui-data-cat-7-solid)',
      'var(--ui-data-cat-8-solid)',
    ],
    wash: [
      'var(--ui-data-cat-1-bg)',
      'var(--ui-data-cat-2-bg)',
      'var(--ui-data-cat-3-bg)',
      'var(--ui-data-cat-4-bg)',
      'var(--ui-data-cat-5-bg)',
      'var(--ui-data-cat-6-bg)',
      'var(--ui-data-cat-7-bg)',
      'var(--ui-data-cat-8-bg)',
    ],
  },
  dark: {
    surface: 'var(--ui-dark-bg-surface)',
    well: 'var(--ui-dark-bg-sunken)',
    solid: [
      'var(--ui-dark-data-cat-1-solid)',
      'var(--ui-dark-data-cat-2-solid)',
      'var(--ui-dark-data-cat-3-solid)',
      'var(--ui-dark-data-cat-4-solid)',
      'var(--ui-dark-data-cat-5-solid)',
      'var(--ui-dark-data-cat-6-solid)',
      'var(--ui-dark-data-cat-7-solid)',
      'var(--ui-dark-data-cat-8-solid)',
    ],
    wash: [
      'var(--ui-dark-data-cat-1-bg)',
      'var(--ui-dark-data-cat-2-bg)',
      'var(--ui-dark-data-cat-3-bg)',
      'var(--ui-dark-data-cat-4-bg)',
      'var(--ui-dark-data-cat-5-bg)',
      'var(--ui-dark-data-cat-6-bg)',
      'var(--ui-dark-data-cat-7-bg)',
      'var(--ui-dark-data-cat-8-bg)',
    ],
  },
};

const SIZE = { md: { width: 160, height: 40 }, sm: { width: 120, height: 32 }, xs: { width: 64, height: 20 } };

type Point = { x: number; y: number };

const round = (n: number) => Math.round(n * 100) / 100;
const getLine = (points: Point[]) => points.map((p, i) => (i === 0 ? 'M' : 'L') + round(p.x) + ' ' + round(p.y)).join('');

// Numbers with commas between. An empty place is a gap, as NaN is in code.
const getNumbers = (text: string) => (text.trim() ? text.split(',').map((part) => (part.trim() ? Number(part) : NaN)) : []);

// The stretches of the line between its gaps.
function getRuns(data: number[], width: number, height: number, low: number, high: number): Point[][] {
  if (data.length === 1) return [[{ x: width / 2, y: height / 2 }]];
  const left = Number.isFinite(data[0]) && !Number.isFinite(data[1]) ? 4 : 2;
  const runs: Point[][] = [[]];
  data.forEach((value, i) => {
    if (!Number.isFinite(value)) return runs.push([]);
    const x = left + (i / (data.length - 1)) * (width - 8 - left);
    const y = high === low ? height / 2 : height - 6 - ((value - low) / (high - low)) * (height - 12);
    return runs[runs.length - 1]!.push({ x, y });
  });
  return runs.filter((run) => run.length > 0);
}

// Bars from the zero line, rounded at the end that is the value.
function getColumns(data: number[], width: number, height: number, low: number, high: number): string[] {
  const [floor, top] = [Math.min(0, low), Math.max(0, high)];
  const getY = (value: number) => (top === floor ? height / 2 : height - ((value - floor) / (top - floor)) * height);
  const zero = getY(0);
  const bar = Math.max(1, Math.min(8, (width - 2 * (data.length - 1)) / data.length));
  return data.map((value, i) => {
    const length = Number.isFinite(value) ? Math.abs(zero - getY(value)) : 0;
    if (length <= 0) return '';
    const x = data.length === 1 ? (width - bar) / 2 : (i * (width - bar)) / (data.length - 1);
    const r = Math.min(4, bar / 2, length);
    const corner = round(r);
    const up = value >= 0;
    const shoulder = round(zero + (up ? r - length : length - r));
    const arc = 'a' + corner + ' ' + corner + ' 0 0 ' + (up ? 1 : 0) + ' ' + corner + ' ';
    return 'M' + round(x) + ' ' + round(zero) + 'V' + shoulder + arc + (up ? -corner : corner) + 'H' + round(x + bar - r) + arc + (up ? corner : -corner) + 'V' + round(zero) + 'Z';
  });
}

export default function Sparkline({
  data = '12, 18, 15, 22, 19, 27, 24, 31, 28, 36',
  variant = 'line',
  series = 1,
  size = 'md',
  hasEndMarker = true,
  isLoading = false,
  domain = '',
  scheme = 'light',
}: {
  /** Numbers with commas between. Leave a place empty for a gap. */
  data?: string;
  variant?: 'line' | 'area' | 'column';
  /** The chart colour. */
  series?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  size?: 'md' | 'sm' | 'xs';
  /** The dot on the last value. Not on columns. */
  hasEndMarker?: boolean;
  isLoading?: boolean;
  /** The lowest and highest value of the scale, as in 0, 100. Empty takes them from the data. Not on columns. */
  domain?: string;
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];
  const { width, height } = SIZE[size];
  const solid = c.solid[series - 1];
  const numbers = getNumbers(data);
  const known = numbers.filter((value) => Number.isFinite(value));
  const [low, high] = [Math.min(...known), Math.max(...known)];
  const span = getNumbers(domain);
  const isWide = span.length === 2;
  const runs = known.length > 0 ? getRuns(numbers, width, height, isWide ? Math.min(span[0]!, low) : low, isWide ? Math.max(span[1]!, high) : high) : [];
  const points = runs.flat();
  const last = points[points.length - 1];
  const isOnePoint = points.length === 1;

  if (isLoading) {
    return <div layer-name="Sparkline loading" style={{ flexShrink: 0, width, height, borderRadius: 'var(--ui-radius-sm)', backgroundColor: c.well }} />;
  }
  return (
    <svg layer-name="Sparkline" width={width} height={height} viewBox={'0 0 ' + width + ' ' + height} fill="none" style={{ flexShrink: 0, overflow: 'visible' }}>
      {variant === 'column' && known.length > 0 && getColumns(numbers, width, height, low, high).map((path, i) => (path ? <path key={i} d={path} fill={solid} /> : null))}
      {variant !== 'column' &&
        runs.flatMap((run, i) =>
          run.length > 1
            ? [
                variant === 'area' ? <path key={'area' + i} d={getLine(run) + 'V' + height + 'H' + round(run[0]!.x) + 'Z'} fill={c.wash[series - 1]} /> : null,
                <path key={'line' + i} d={getLine(run)} stroke={solid} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />,
              ]
            : run[0] !== last || !hasEndMarker || isOnePoint
              ? [<circle key={'point' + i} cx={run[0]!.x} cy={run[0]!.y} r={4} fill={solid} />]
              : [],
        )}
      {variant !== 'column' && hasEndMarker && last && !isOnePoint && <circle cx={last.x} cy={last.y} r={6} fill={c.surface} />}
      {variant !== 'column' && hasEndMarker && last && !isOnePoint && <circle cx={last.x} cy={last.y} r={4} fill={solid} />}
    </svg>
  );
}
