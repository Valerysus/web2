import { PRIORITY_LABELS, cn } from '@/lib/utils';

const TONES: Record<string, string> = {
  HIGH: 'bg-rose-500',
  MEDIUM: 'bg-amber-500',
  LOW: 'bg-sky-500',
};

export function PriorityBars({ data }: { data: { priority: string; count: number }[] }) {
  const max = Math.max(1, ...data.map((item) => item.count));

  return (
    <div className="space-y-3">
      {data.map((item) => (
        <div key={item.priority}>
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="text-slate-600 dark:text-slate-300">{PRIORITY_LABELS[item.priority]}</span>
            <span className="font-medium text-slate-800 dark:text-slate-100">{item.count}</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/10">
            <div
              className={cn('h-full rounded-full transition-all duration-500', TONES[item.priority])}
              style={{ width: `${(item.count / max) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}