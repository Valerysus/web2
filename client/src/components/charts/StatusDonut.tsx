import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { STATUS_LABELS } from '@/lib/utils';

const COLORS: Record<string, string> = {
  PLANNED: '#94a3b8',
  IN_PROGRESS: '#f59e0b',
  DONE: '#22c55e',
};

export function StatusDonut({ data }: { data: { status: string; count: number }[] }) {
  const total = data.reduce((sum, item) => sum + item.count, 0);

  if (total === 0) {
    return (
      <div className="flex h-[180px] items-center justify-center text-xs text-slate-400">
        Ще немає задач для статистики
      </div>
    );
  }

  return (
    <div className="relative h-[180px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="count"
            nameKey="status"
            innerRadius={52}
            outerRadius={74}
            paddingAngle={3}
            strokeWidth={0}
          >
            {data.map((entry) => (
              <Cell key={entry.status} fill={COLORS[entry.status] ?? '#cbd5e1'} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{ borderRadius: 12, fontSize: 12, border: '1px solid rgba(148,163,184,0.25)' }}
            formatter={(value: number, name: string) => [value, STATUS_LABELS[name] ?? name]}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-semibold text-slate-900 dark:text-white">{total}</span>
        <span className="text-[10px] uppercase tracking-wide text-slate-500">задач</span>
      </div>
    </div>
  );
}