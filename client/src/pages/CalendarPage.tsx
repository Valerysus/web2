import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addDays,
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { uk } from 'date-fns/locale';
import { CalendarDays, ChevronLeft, ChevronRight, GripVertical, Sparkles } from 'lucide-react';
import { aiApi, tasksApi } from '@/api/endpoints';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { AiDraftPanel } from '@/components/ai/AiDraftPanel';
import { AiErrorNotice } from '@/components/ai/AiErrorNotice';
import { useToast } from '@/hooks/useToast';
import { PRIORITY_LABELS, cn, formatMinutes, priorityTone, toDayKey } from '@/lib/utils';
import type { OverloadAnalysis, Task } from '@/types';

type ViewMode = 'month' | 'week';

export function CalendarPage() {
  const [cursor, setCursor] = useState(new Date());
  const [view, setView] = useState<ViewMode>('month');
  const [dragging, setDragging] = useState<Task | null>(null);
  const [dragOver, setDragOver] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<{ data: OverloadAnalysis; source: string; warning?: string } | null>(null);

  const queryClient = useQueryClient();
  const { notify } = useToast();

  const range = useMemo(() => {
    if (view === 'week') {
      const start = startOfWeek(cursor, { weekStartsOn: 1 });
      return { start, end: endOfWeek(cursor, { weekStartsOn: 1 }) };
    }
    const start = startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(cursor), { weekStartsOn: 1 });
    return { start, end };
  }, [cursor, view]);

  const from = toDayKey(range.start);
  const to = toDayKey(range.end);

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['calendar', from, to],
    queryFn: () => tasksApi.calendar(from, to),
  });

  const days = useMemo(
    () => eachDayOfInterval({ start: range.start, end: range.end }),
    [range],
  );

  const tasksByDay = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const task of tasks) {
      const anchor = task.scheduledDate ?? task.dueDate;
      if (!anchor) continue;
      const key = anchor.slice(0, 10);
      map.set(key, [...(map.get(key) ?? []), task]);
    }
    return map;
  }, [tasks]);

  const moveTask = useMutation({
    mutationFn: ({ id, date }: { id: string; date: string }) => tasksApi.move(id, date),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['calendar'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['tasks'] });
      notify('Задачу перенесено', 'success');
    },
    onError: (error: Error) => notify(error.message, 'error'),
  });

  const overloadMutation = useMutation({
    mutationFn: () => aiApi.overload(toDayKey(startOfWeek(cursor, { weekStartsOn: 1 }))),
    onSuccess: (result) => setAnalysis({ data: result.data, source: result.source, warning: result.warning }),
    onError: (error: Error) => notify(error.message, 'error'),
  });

  const applySuggestion = useMutation({
    mutationFn: ({ taskId, toDate }: { taskId: string; toDate: string }) => tasksApi.move(taskId, toDate),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['calendar'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      notify('Задачу перенесено за рекомендацією', 'success');
    },
    onError: (error: Error) => notify(error.message, 'error'),
  });

  const handleDrop = (day: Date) => {
    if (!dragging) return;
    const key = toDayKey(day);
    const current = dragging.scheduledDate?.slice(0, 10);
    if (current !== key) moveTask.mutate({ id: dragging.id, date: key });
    setDragging(null);
    setDragOver(null);
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Календар</h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Перетягніть задачу на інший день, щоб перенести
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl bg-slate-100 p-1 dark:bg-white/5">
            {(['month', 'week'] as ViewMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setView(mode)}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-medium transition',
                  view === mode
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-white/10 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400',
                )}
              >
                {mode === 'month' ? 'Місяць' : 'Тиждень'}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setCursor(view === 'month' ? subMonths(cursor, 1) : addDays(cursor, -7))}
              className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5"
              aria-label="Попередній період"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[150px] text-center text-sm font-medium text-slate-800 dark:text-slate-100">
              {view === 'month'
                ? format(cursor, 'LLLL yyyy', { locale: uk })
                : `${format(range.start, 'd MMM', { locale: uk })} — ${format(range.end, 'd MMM', { locale: uk })}`}
            </span>
            <button
              type="button"
              onClick={() => setCursor(view === 'month' ? addMonths(cursor, 1) : addDays(cursor, 7))}
              className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5"
              aria-label="Наступний період"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <Button variant="secondary" size="sm" onClick={() => setCursor(new Date())}>
            Сьогодні
          </Button>
          <Button size="sm" onClick={() => overloadMutation.mutate()} loading={overloadMutation.isPending}>
            <Sparkles className="h-3.5 w-3.5" /> Аналіз тижня
          </Button>
        </div>
      </div>

      {analysis && (
        <AiDraftPanel
          title="Аналіз перевантаження тижня"
          source={analysis.source as 'model' | 'cache' | 'fallback'}
          warning={analysis.warning}
          onReject={() => setAnalysis(null)}
          onRegenerate={() => overloadMutation.mutate()}
          busy={overloadMutation.isPending}
        >
          <div className="flex flex-wrap gap-2">
            <Badge tone={analysis.data.overloaded ? 'danger' : 'success'}>
              {analysis.data.overloaded ? 'Перевантажено' : 'Збалансовано'}
            </Badge>
            <Badge tone="accent">Навантаження {analysis.data.loadPercent}%</Badge>
            <Badge tone="info">Конфліктів: {analysis.data.conflicts.length}</Badge>
          </div>

          <p className="text-xs leading-relaxed">{analysis.data.summary}</p>

          {analysis.data.conflicts.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Конфлікти</p>
              {analysis.data.conflicts.map((conflict, index) => (
                <p key={index} className="rounded-lg bg-white/70 px-3 py-2 text-[11px] dark:bg-white/5">
                  {conflict.reason}
                </p>
              ))}
            </div>
          )}

          {analysis.data.suggestions.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Рекомендації</p>
              {analysis.data.suggestions.map((suggestion, index) => {
                const task = tasks.find((item) => item.id === suggestion.taskId);
                return (
                  <div
                    key={index}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/70 px-3 py-2 dark:bg-white/5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-medium text-slate-800 dark:text-slate-100">
                        {task?.title ?? suggestion.taskId}
                      </p>
                      <p className="text-[10px] text-slate-500">{suggestion.reason}</p>
                    </div>
                    {suggestion.action === 'RESCHEDULE' && suggestion.toDate && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          applySuggestion.mutate({ taskId: suggestion.taskId, toDate: suggestion.toDate as string })
                        }
                        loading={applySuggestion.isPending}
                      >
                        Перенести на {suggestion.toDate.slice(5)}
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </AiDraftPanel>
      )}

      {overloadMutation.isError && (
        <AiErrorNotice
          message={overloadMutation.error instanceof Error ? overloadMutation.error.message : 'Помилка аналізу'}
        />
      )}

      <Card className="p-3 sm:p-4">
        <div className="mb-2 grid grid-cols-7 gap-1.5">
          {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'].map((label) => (
            <div key={label} className="py-1 text-center text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              {label}
            </div>
          ))}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: view === 'week' ? 7 : 35 }).map((_, index) => (
              <div key={index} className="skeleton h-24 rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-7 gap-1.5">
            {days.map((day) => {
              const key = toDayKey(day);
              const dayTasks = tasksByDay.get(key) ?? [];
              const inMonth = isSameMonth(day, cursor);
              const today = isToday(day);

              return (
                <div
                  key={key}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setDragOver(key);
                  }}
                  onDragLeave={() => setDragOver((current) => (current === key ? null : current))}
                  onDrop={() => handleDrop(day)}
                  className={cn(
                    'min-h-[104px] rounded-xl border p-1.5 transition',
                    view === 'week' && 'min-h-[220px]',
                    dragOver === key
                      ? 'border-accent-400 bg-accent-500/10'
                      : 'border-slate-200/70 bg-white dark:border-white/10 dark:bg-white/[0.02]',
                    !inMonth && view === 'month' && 'opacity-45',
                  )}
                >
                  <div className="mb-1 flex items-center justify-between px-0.5">
                    <span
                      className={cn(
                        'flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-medium',
                        today
                          ? 'bg-accent-500 text-white'
                          : 'text-slate-500 dark:text-slate-400',
                      )}
                    >
                      {format(day, 'd')}
                    </span>
                    {dayTasks.length > 0 && (
                      <span className="text-[9px] text-slate-400">{dayTasks.length}</span>
                    )}
                  </div>

                  <div className="space-y-1">
                    {dayTasks.slice(0, view === 'week' ? 8 : 3).map((task) => (
                      <div
                        key={task.id}
                        draggable
                        onDragStart={() => setDragging(task)}
                        onDragEnd={() => {
                          setDragging(null);
                          setDragOver(null);
                        }}
                        className={cn(
                          'group cursor-grab rounded-lg px-1.5 py-1 text-[10px] leading-tight transition active:cursor-grabbing',
                          task.status === 'DONE'
                            ? 'bg-emerald-500/10 text-emerald-700 line-through dark:text-emerald-400'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10',
                        )}
                        title={`${task.title}${task.estimateMinutes ? ` · ${formatMinutes(task.estimateMinutes)}` : ''}`}
                      >
                        <div className="flex items-start gap-1">
                          <GripVertical className="mt-0.5 h-2.5 w-2.5 shrink-0 opacity-0 transition group-hover:opacity-60" />
                          <span className="line-clamp-2 flex-1">{task.title}</span>
                        </div>
                        <span className={cn('mt-0.5 inline-block rounded px-1 text-[9px]', priorityTone(task.priority))}>
                          {PRIORITY_LABELS[task.priority]}
                        </span>
                      </div>
                    ))}

                    {dayTasks.length > (view === 'week' ? 8 : 3) && (
                      <p className="px-1 text-[9px] text-slate-400">
                        +{dayTasks.length - (view === 'week' ? 8 : 3)} ще
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {tasks.length === 0 && !isLoading && (
        <div className="flex items-center gap-2 rounded-xl bg-slate-100/70 px-4 py-3 text-xs text-slate-600 dark:bg-white/5 dark:text-slate-300">
          <CalendarDays className="h-4 w-4" />
          У цьому періоді немає задач із датами. Додайте дедлайн або заплановану дату в планері.
        </div>
      )}
    </div>
  );
}