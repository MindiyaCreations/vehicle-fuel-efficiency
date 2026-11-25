import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { formatMoney } from '../utils/currency';

const tooltipProps = {
  contentStyle: { background: 'var(--surface-color)', border: '1px solid var(--surface-border)', borderRadius: '8px' },
  itemStyle: { color: 'var(--text-primary)' },
  cursor: { fill: 'var(--subtle)' }
};

const axisProps = { stroke: 'var(--text-secondary)', tick: { fontSize: 12 } };
const grid = <CartesianGrid strokeDasharray="3 3" stroke="var(--surface-border)" vertical={false} />;

// Loaded on demand: recharts is the heaviest dependency in the app
export default function FuelCharts({ data, currency }) {
  const hasEconomy = data.some((d) => d.kml !== null);

  return (
    <div className="chart-grid">
      <div className="glass-panel">
        <h3>Monthly cost</h3>
        {data.length > 0 ? (
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data}>
                {grid}
                <XAxis dataKey="month" {...axisProps} />
                <YAxis width={48} {...axisProps} />
                <Tooltip {...tooltipProps} formatter={(value) => formatMoney(value, currency)} />
                <Bar dataKey="cost" fill="var(--primary)" radius={[4, 4, 0, 0]} maxBarSize={56} name="Cost" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="empty-state">No bills yet. Add one to see your monthly cost.</div>
        )}
      </div>

      <div className="glass-panel">
        <h3>Fuel economy (km/L)</h3>
        {hasEconomy ? (
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                {grid}
                <XAxis dataKey="month" {...axisProps} />
                <YAxis width={48} {...axisProps} />
                <Tooltip {...tooltipProps} />
                <Line type="monotone" dataKey="kml" stroke="var(--purple)" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} connectNulls name="km/L" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="empty-state">Economy appears after two full-tank bills for the same vehicle.</div>
        )}
      </div>
    </div>
  );
}
