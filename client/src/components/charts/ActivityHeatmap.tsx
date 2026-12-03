import { cn } from '@/lib/utils';
import type { DashboardData } from '@/types';

export function ActivityHeatmap({ data }: { data: DashboardData['activity'] }) {
  const max = Math.max(1, ...data.map((day) => day.completed));

  return (
    <div className="flex items-end gap-1.5">
      {data.map((day) => {
        const intensity = day.completed / max;
        return (
          <div key={day.date} className="group relative flex flex-1 flex-col items-center gap-1">
            <div
              className={cn(
                'w-full rounded-md transition-all',
                day.completed === 0 && !day.diary
                  ? 'bg-slate-200/70 dark:bg-white/10'
                  : 'bg-accent-500',
              )}
              style={{
                height: `${Math.max(6, 8 + intensity * 34)}px`,
                opacity: day.completed === 0 && !day.diary ? 1 : 0.35 + intensity * 0.65,
              }}
            />
            {day.diary && <span className="h-1 w-1 rounded-full bg-emerald-500" />}
            <span className="text-[9px] text-slate-400">{day.date.slice(8)}</span>

            <div className="pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded-lg bg-slate-900 px-2 py-1 text-[10px] text-white group-hover:block">
              {day.date}: {day.completed} задач{day.diary ? ' · запис' : ''}
            </div>
          </div>
        );
      })}
    </div>
  );
}