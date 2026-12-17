// Calendar as a Paper component: a view of calendar.tsx (ADR 0034), not
// distributed. Dates are written 2026-08-03 and months 2026-08, where code takes
// a Date. Names are in English; in code they follow the reader's language.
// The shadow is --ui-shadow-sm, which Paper cannot hold as a token.
// Not drawn: hover and focus on the month and year in the header.
import ChromeControl from '../header/chrome-control.paper.tsx';
import CalendarDay from './calendar-day.paper.tsx';
import CalendarOption from './calendar-option.paper.tsx';

const COLOR = {
  light: {
    fill: 'var(--ui-bg-surface)',
    ink: 'var(--ui-text-primary)',
    open: 'var(--ui-text-link)',
    weekday: 'var(--ui-text-muted)',
    shadowFar: 'color-mix(in srgb, var(--ui-text-primary) 16%, transparent)',
  },
  dark: {
    fill: 'var(--ui-dark-bg-surface)',
    ink: 'var(--ui-dark-text-primary)',
    open: 'var(--ui-dark-text-link)',
    weekday: 'var(--ui-dark-text-muted)',
    shadowFar: 'color-mix(in srgb, var(--ui-dark-bg-base) 25.6%, transparent)',
  },
};

const BUTTON_LG = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-button-lg)',
  fontWeight: 'var(--ui-text-button-lg-weight)' as never,
  lineHeight: 'var(--ui-text-button-lg-leading)',
  letterSpacing: 'var(--ui-text-button-lg-tracking)',
};
const LABEL_MD = {
  fontFamily: 'var(--ui-font-body)',
  fontSize: 'var(--ui-text-label-md)',
  fontWeight: 'var(--ui-text-label-md-weight)' as never,
  lineHeight: 'var(--ui-text-label-md-leading)',
  letterSpacing: 'var(--ui-text-label-md-tracking)',
};

// Griddy Chevron Left, Right, Up and Down.
const LEFT = 'm14.97 20.03-7.145-7.145a1.258 1.258 0 0 1 0-1.77L14.97 3.97l1.06 1.06L9.06 12l6.97 6.97-1.06 1.06Z';
const RIGHT = 'm9.03 20.03-1.06-1.06L14.94 12 7.97 5.03l1.06-1.06 7.145 7.145c.485.485.485 1.28 0 1.77L9.03 20.03Z';
const UP = 'M18.97 16.03 12 9.06l-6.97 6.97-1.06-1.06 7.145-7.145a1.258 1.258 0 0 1 1.77 0l7.145 7.145-1.06 1.06Z';
const DOWN = 'M12 16.54c-.32 0-.64-.12-.885-.365L3.97 9.03l1.06-1.06L12 14.94l6.97-6.97 1.06 1.06-7.145 7.145a1.245 1.245 0 0 1-.885.365Z';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "2026-08-03" as numbers. A part that is missing is 0. */
const parse = (text: string) => {
  const [year = 0, month = 0, day = 0] = text.split('-').map(Number);
  return { year, month, day };
};

export default function Calendar({
  value = '2026-08-03',
  month = '2026-08',
  today = '2026-08-02',
  isDateDisabled = '',
  weekStartsOn = 0,
  state = 'days',
  scheme = 'light',
}: {
  /** The chosen date, as 2026-08-03. Empty when there is none. */
  value?: string;
  /** The month shown, as 2026-08. */
  month?: string;
  /** Outlined, as 2026-08-02. */
  today?: string;
  /** Days of this month that cannot be chosen, as 8,9,15. In code this is a function. */
  isDateDisabled?: string;
  /** 0 is Sunday and 1 is Monday. */
  weekStartsOn?: 0 | 1;
  /** Paper only. The month or year is open. In code a press opens it. */
  state?: 'days' | 'months' | 'years';
  /** Paper only. In code this comes from the page. */
  scheme?: 'light' | 'dark';
}) {
  const c = COLOR[scheme];
  const shown = parse(month);
  const chosen = parse(value);
  const now = parse(today);
  const off = isDateDisabled.split(',').map(Number);

  // Days before the first, then every day, then blanks to the end of the week.
  const lead = (new Date(shown.year, shown.month - 1, 1).getDay() - weekStartsOn + 7) % 7;
  const length = new Date(shown.year, shown.month, 0).getDate();
  const weeks = Array.from({ length: Math.ceil((lead + length) / 7) }, (_, w) => Array.from({ length: 7 }, (__, d) => w * 7 + d - lead + 1));
  const isShown = (date: { year: number; month: number }) => date.year === shown.year && date.month === shown.month;

  // The open select is 292px high and opens with the chosen row in the middle.
  const years = Array.from({ length: 9 }, (_, row) => Array.from({ length: 3 }, (__, column) => shown.year - 13 + row * 3 + column));
  const scroll = state === 'years' ? 30 : Math.min(180, Math.max(0, (shown.month - 1) * 40 - 130));
  const chevron = { left: LEFT, right: RIGHT };
  const arrow = (side: 'left' | 'right') => (
    <ChromeControl scheme={scheme}>
      <svg layer-name="Chevron" width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
        <path d={chevron[side]} style={{ fill: c.ink }} />
      </svg>
    </ChromeControl>
  );

  return (
    <div
      layer-name="Calendar"
      style={{
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0,
        boxSizing: 'border-box',
        width: 320,
        gap: 'var(--ui-space-lg)',
        padding: 'var(--ui-space-lg)',
        borderRadius: 'var(--ui-radius-lg)',
        backgroundColor: c.fill,
        boxShadow: '0 0.5px 1.5px ' + c.shadowFar,
      }}
    >
      <div layer-name="Header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--ui-space-sm)' }}>
        {arrow('left')}
        <div layer-name="Selects" style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--ui-space-xs)' }}>
          {[
            { name: MONTHS[shown.month - 1], isOpen: state === 'months' },
            { name: String(shown.year), isOpen: state === 'years' },
          ].map(({ name, isOpen }) => (
            <div key={name} layer-name="Select" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', height: 24, gap: 'var(--ui-space-xs)', padding: 'var(--ui-space-xs)', borderRadius: 'var(--ui-radius-sm)' }}>
              <span layer-name="Select name" style={{ ...BUTTON_LG, color: isOpen ? c.open : c.ink }}>
                {name}
              </span>
              <svg layer-name="Select chevron" width="16" height="16" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
                <path d={isOpen ? UP : DOWN} style={{ fill: isOpen ? c.open : c.ink }} />
              </svg>
            </div>
          ))}
        </div>
        {arrow('right')}
      </div>
      {state === 'days' && (
        <div layer-name="Grid" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--ui-space-xs)' }}>
          <div layer-name="Weekdays" style={{ display: 'flex', gap: 'var(--ui-space-xs)', paddingBottom: 'var(--ui-space-sm)' }}>
            {WEEKDAYS.map((_, i) => (
              <div key={i} layer-name="Weekday" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexGrow: 1, flexBasis: 0, paddingBlock: 'var(--ui-space-sm)' }}>
                <span layer-name="Weekday name" style={{ ...LABEL_MD, color: c.weekday }}>
                  {WEEKDAYS[(i + weekStartsOn) % 7]}
                </span>
              </div>
            ))}
          </div>
          {weeks.map((days, w) => (
            <div key={w} layer-name="Week" style={{ display: 'flex', gap: 'var(--ui-space-xs)' }}>
              {days.map((day) =>
                day < 1 || day > length ? (
                  <div key={day} layer-name="Blank" style={{ flexGrow: 1, flexBasis: 0 }} />
                ) : (
                  <CalendarDay key={day} scheme={scheme} isSelected={isShown(chosen) && chosen.day === day} isToday={isShown(now) && now.day === day} isDisabled={off.includes(day)}>
                    {String(day)}
                  </CalendarDay>
                ),
              )}
            </div>
          ))}
        </div>
      )}
      {state !== 'days' && (
        // The view is 4px larger on every side, so it does not clip today's outline or the focus ring.
        <div layer-name="List" style={{ position: 'relative', flexShrink: 0, height: 292 }}>
          <div layer-name="View" style={{ position: 'absolute', top: -4, left: -4, right: -4, height: 300, overflow: 'clip' }}>
            <div layer-name="Options" style={{ position: 'absolute', top: 4 - scroll, left: 4, right: 4, display: 'flex', flexDirection: 'column', gap: 'var(--ui-space-sm)' }}>
              {state === 'months' &&
                MONTHS.map((name, i) => (
                  <div key={name} layer-name="Month" style={{ display: 'flex' }}>
                    <CalendarOption scheme={scheme} isSelected={i === shown.month - 1} isCurrent={i === now.month - 1 && now.year === shown.year}>
                      {name}
                    </CalendarOption>
                  </div>
                ))}
              {state === 'years' &&
                years.map((row) => (
                  <div key={row[0]} layer-name="Years" style={{ display: 'flex', gap: 'var(--ui-space-sm)' }}>
                    {row.map((year) => (
                      <CalendarOption key={year} scheme={scheme} isSelected={year === shown.year} isCurrent={year === now.year}>
                        {String(year)}
                      </CalendarOption>
                    ))}
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
