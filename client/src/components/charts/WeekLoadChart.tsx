import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DashboardData } from '@/types';

export function WeekLoadChart({ data }: { data: DashboardData['weekLoad'] }) {
  const chartData = data.map((day) => ({
    label: day.label,
    planned: Math.round((day.plannedMinutes / 60) * 10) / 10,
    completed: Math.round((day.completedMinutes / 60) * 10) / 10,
    capacity: Math.round((day.capacityMinutes / 60) * 10) / 10,
  }));

  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="plannedGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7c5cfc" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#7c5cfc" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="4 4" stroke="currentColor" className="text-slate-200 dark:text-white/10" vertical={false} />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: 'currentColor' }}
            className="text-slate-500 dark:text-slate-400"
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: 'currentColor' }}
            className="text-slate-500 dark:text-slate-400"
            unit="г"
          />
          <Tooltip
            contentStyle={{
              borderRadius: 12,
              border: '1px solid rgba(148,163,184,0.25)',
              fontSize: 12,
              background: 'rgba(255,255,255,0.96)',
              color: '#0f172a',
            }}
            formatter={(value: number, name: string) => [
              `${value} год`,
              name === 'planned' ? 'Заплановано' : name === 'completed' ? 'Виконано' : 'Місткість',
            ]}
          />
          <Area
            type="monotone"
            dataKey="capacity"
            stroke="#94a3b8"
            strokeDasharray="5 5"
            strokeWidth={1.5}
            fill="transparent"
          />
          <Area
            type="monotone"
            dataKey="planned"
            stroke="#7c5cfc"
            strokeWidth={2.5}
            fill="url(#plannedGradient)"
          />
          <Area
            type="monotone"
            dataKey="completed"
            stroke="#22c55e"
            strokeWidth={2}
            fill="transparent"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}