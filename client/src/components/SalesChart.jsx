import { useState } from 'react';
import { money } from '../format';

const label = (day, options) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', ...options });

function niceMax(value) {
  if (value <= 0) return 1000;
  const step = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 5, 10].map((m) => m * step).find((m) => m >= value);
}

// Sales per day: one series, so no legend. Hover or tab to a bar for its numbers.
export default function SalesChart({ days }) {
  const [active, setActive] = useState(null);
  const max = niceMax(Math.max(...days.map((d) => d.sales)));
  const shown = days[active];

  return (
    <div className="chart">
      <div className="chart-plot" onMouseLeave={() => setActive(null)}>
        {[1, 0.5, 0].map((f) => (
          <div key={f} className="chart-line" style={{ bottom: `${f * 100}%` }}><span>{money(max * f)}</span></div>
        ))}
        <div className="chart-bars">
          {days.map((d, i) => (
            <button
              key={d.day}
              type="button"
              className="chart-col"
              aria-label={`${label(d.day, { day: 'numeric', month: 'long' })}: ${money(d.sales)}, ${d.orders} orders`}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
            >
              <span className="chart-bar" style={{ height: `${(d.sales / max) * 100}%` }} />
            </button>
          ))}
        </div>
        {shown && (
          <div className="chart-tip" style={{ left: `${Math.min(88, Math.max(12, ((active + 0.5) / days.length) * 100))}%` }}>
            <strong>{money(shown.sales)}</strong>
            {label(shown.day, { weekday: 'short', day: 'numeric', month: 'short' })} · {shown.orders} order{shown.orders === 1 ? '' : 's'}
          </div>
        )}
      </div>
      <div className="chart-days">
        {days.map((d, i) => <span key={d.day}>{i % 3 === 1 ? label(d.day, { day: 'numeric', month: 'short' }) : ''}</span>)}
      </div>
    </div>
  );
}
