import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { Filter, ListChecks, Plus, Search, Sparkles, X } from 'lucide-react';
import { aiApi, tasksApi } from '@/api/endpoints';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonRows } from '@/components/ui/Skeleton';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { TaskFormModal, type TaskFormValues } from '@/components/tasks/TaskFormModal';
import { TaskRow } from '@/components/tasks/TaskRow';
import { AiDraftPanel } from '@/components/ai/AiDraftPanel';
import { AiErrorNotice } from '@/components/ai/AiErrorNotice';
import { useToast } from '@/hooks/useToast';
import { PRIORITY_LABELS, STATUS_LABELS, cn, formatMinutes } from '@/lib/utils';
import type { Task, TaskBreakdown } from '@/types';

const STATUS_TABS = [
  { key: '', label: 'Усі' },
  { key: 'PLANNED', label: 'Планую' },
  { key: 'IN_PROGRESS', label: 'В процесі' },
  { key: 'DONE', label: 'Завершено' },
];

export function TasksPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { notify } = useToast();

  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [search, setSearch] = useState('');
  const [overdue, setOverdue] = useState(searchParams.get('overdue') === 'true');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);
  const [breakdown, setBreakdown] = useState<{ task: Task; data: TaskBreakdown; source: string; warning?: string } | null>(null);

  const filters = useMemo(
    () => ({
      ...(status ? { status } : {}),
      ...(priority ? { priority } : {}),
      ...(search.trim() ? { search: search.trim() } : {}),
      ...(overdue ? { overdue: 'true' } : {}),
    }),
    [status, priority, search, overdue],
  );

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['tasks', filters],
    queryFn: () => tasksApi.list(filters),
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: tasksApi.categories,
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['tasks'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const createTask = useMutation({
    mutationFn: (values: TaskFormValues) =>
      tasksApi.create({
        title: values.title,
        description: values.description || null,
        status: values.status,
        priority: values.priority,
        categoryId: values.categoryId || null,
        dueDate: values.dueDate || null,
        scheduledDate: values.scheduledDate || null,
        estimateMinutes: values.estimateMinutes ? Number(values.estimateMinutes) : null,
        progress: values.progress,
        subtasks: values.subtasks.filter((subtask) => subtask.title.trim()),
      }),
    onSuccess: () => {
      invalidate();
      setFormOpen(false);
      notify('Задачу створено', 'success');
    },
    onError: (error: Error) => notify(error.message, 'error'),
  });

  const updateTask = useMutation({
    mutationFn: ({ id, values }: { id: string; values: TaskFormValues }) =>
      tasksApi.update(id, {
        title: values.title,
        description: values.description || null,
        status: values.status,
        priority: values.priority,
        categoryId: values.categoryId || null,
        dueDate: values.dueDate || null,
        scheduledDate: values.scheduledDate || null,
        estimateMinutes: values.estimateMinutes ? Number(values.estimateMinutes) : null,
        progress: values.progress,
        subtasks: values.subtasks.filter((subtask) => subtask.title.trim()),
      }),
    onSuccess: () => {
      invalidate();
      setFormOpen(false);
      setEditing(null);
      notify('Зміни збережено', 'success');
    },
    onError: (error: Error) => notify(error.message, 'error'),
  });

  const deleteTask = useMutation({
    mutationFn: (id: string) => tasksApi.remove(id),
    onSuccess: () => {
      invalidate();
      setDeleting(null);
      notify('Задачу видалено', 'success');
    },
    onError: (error: Error) => notify(error.message, 'error'),
  });

  const toggleDone = useMutation({
    mutationFn: (task: Task) =>
      tasksApi.update(task.id, { status: task.status === 'DONE' ? 'PLANNED' : 'DONE' }),
    onSuccess: invalidate,
    onError: (error: Error) => notify(error.message, 'error'),
  });

  const toggleSubtask = useMutation({
    mutationFn: ({ taskId, subtaskId, isDone }: { taskId: string; subtaskId: string; isDone: boolean }) =>
      tasksApi.toggleSubtask(taskId, subtaskId, isDone),
    onSuccess: invalidate,
    onError: (error: Error) => notify(error.message, 'error'),
  });

  const breakdownMutation = useMutation({
    mutationFn: (task: Task) => aiApi.breakdown({ taskId: task.id }),
    onSuccess: (result, task) => {
      setBreakdown({ task, data: result.data, source: result.source, warning: result.warning });
    },
    onError: (error: Error) => notify(error.message, 'error'),
  });

  const applyBreakdown = useMutation({
    mutationFn: () => {
      if (!breakdown) throw new Error('Немає чернетки');
      return tasksApi.update(breakdown.task.id, {
        estimateMinutes: breakdown.data.estimateMinutes,
        subtasks: breakdown.data.steps.map((step) => ({ title: step.title, isDone: false })),
      });
    },
    onSuccess: () => {
      invalidate();
      setBreakdown(null);
      notify('Оцінку та підкроки застосовано', 'success');
    },
    onError: (error: Error) => notify(error.message, 'error'),
  });

  const grouped = useMemo(() => {
    const order = ['IN_PROGRESS', 'PLANNED', 'DONE'];
    return order
      .map((key) => ({ key, items: tasks.filter((task) => task.status === key) }))
      .filter((group) => group.items.length > 0);
  }, [tasks]);

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Планер задач</h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {tasks.length} задач · {tasks.filter((task) => task.status === 'DONE').length} завершено
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4" /> Нова задача
        </Button>
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1 dark:bg-white/5">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatus(tab.key)}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-medium transition',
                  status === tab.key
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-white/10 dark:text-white'
                    : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200',
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative min-w-[180px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Пошук за назвою…"
              className="input py-2 pl-8 text-xs"
            />
          </div>

          <select
            value={priority}
            onChange={(event) => setPriority(event.target.value)}
            className="input w-auto py-2 text-xs"
            aria-label="Фільтр за пріоритетом"
          >
            <option value="">Усі пріоритети</option>
            {Object.entries(PRIORITY_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              setOverdue((value) => !value);
              setSearchParams(overdue ? {} : { overdue: 'true' });
            }}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition',
              overdue
                ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5',
            )}
          >
            <Filter className="h-3.5 w-3.5" /> Прострочені
          </button>

          {(status || priority || search || overdue) && (
            <button
              type="button"
              onClick={() => {
                setStatus('');
                setPriority('');
                setSearch('');
                setOverdue(false);
                setSearchParams({});
              }}
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            >
              <X className="h-3.5 w-3.5" /> Скинути
            </button>
          )}
        </div>
      </Card>

      {breakdown && (
        <AiDraftPanel
          title={`Декомпозиція: ${breakdown.task.title}`}
          source={breakdown.source as 'model' | 'cache' | 'fallback'}
          warning={breakdown.warning}
          onAccept={() => applyBreakdown.mutate()}
          onReject={() => setBreakdown(null)}
          onRegenerate={() => breakdownMutation.mutate(breakdown.task)}
          acceptLabel="Застосувати оцінку та підкроки"
          busy={applyBreakdown.isPending || breakdownMutation.isPending}
        >
          <div className="flex flex-wrap gap-2">
            <span className="chip bg-white/70 text-[11px] dark:bg-white/10">
              Оцінка: {formatMinutes(breakdown.data.estimateMinutes)}
            </span>
            <span className="chip bg-white/70 text-[11px] dark:bg-white/10">
              Складність: {breakdown.data.complexity === 'HIGH' ? 'висока' : breakdown.data.complexity === 'MEDIUM' ? 'середня' : 'низька'}
            </span>
          </div>

          <ol className="space-y-2">
            {breakdown.data.steps.map((step, index) => (
              <li key={index} className="rounded-xl bg-white/70 px-3 py-2 dark:bg-white/5">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-medium text-slate-800 dark:text-slate-100">
                    {index + 1}. {step.title}
                  </p>
                  <span className="shrink-0 text-[10px] text-slate-500">{formatMinutes(step.minutes)}</span>
                </div>
                {step.rationale && (
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                    {step.rationale}
                  </p>
                )}
              </li>
            ))}
          </ol>

          {breakdown.data.risks.length > 0 && (
            <ul className="space-y-1 text-[11px] text-amber-700 dark:text-amber-400">
              {breakdown.data.risks.map((risk, index) => (
                <li key={index}>• {risk}</li>
              ))}
            </ul>
          )}
        </AiDraftPanel>
      )}

      {isLoading ? (
        <Card>
          <SkeletonRows rows={6} />
        </Card>
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="Задач не знайдено"
          description="Змініть фільтри або створіть нову задачу — платформа допоможе оцінити час і розбити її на кроки."
          action={
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4" /> Створити задачу
            </Button>
          }
        />
      ) : (
        <div className="space-y-5">
          {grouped.map((group) => (
            <div key={group.key}>
              <div className="mb-2 flex items-center gap-2">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {STATUS_LABELS[group.key]}
                </h2>
                <span className="chip bg-slate-500/10 text-[10px] text-slate-600 dark:text-slate-300">
                  {group.items.length}
                </span>
              </div>

              <div className="space-y-2">
                {group.items.map((task) => (
                  <div key={task.id}>
                    <TaskRow
                      task={task}
                      onToggleDone={() => toggleDone.mutate(task)}
                      onEdit={() => {
                        setEditing(task);
                        setFormOpen(true);
                      }}
                      onDelete={() => setDeleting(task)}
                      onToggleSubtask={(subtaskId, isDone) =>
                        toggleSubtask.mutate({ taskId: task.id, subtaskId, isDone })
                      }
                    />
                    <div className="mt-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => breakdownMutation.mutate(task)}
                        disabled={breakdownMutation.isPending}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-accent-600 transition hover:text-accent-700 disabled:opacity-50 dark:text-accent-400"
                      >
                        <Sparkles className="h-3 w-3" />
                        {breakdownMutation.isPending && breakdownMutation.variables?.id === task.id
                          ? 'Аналіз…'
                          : 'ШІ: оцінити та розбити'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {breakdownMutation.isError && (
        <AiErrorNotice
          message={
            breakdownMutation.error instanceof Error
              ? breakdownMutation.error.message
              : 'Не вдалося отримати декомпозицію'
          }
        />
      )}

      <TaskFormModal
        open={formOpen}
        task={editing}
        categories={categories}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        onSubmit={(values) => {
          if (editing) updateTask.mutate({ id: editing.id, values });
          else createTask.mutate(values);
        }}
        loading={createTask.isPending || updateTask.isPending}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Видалити задачу?"
        description={`«${deleting?.title ?? ''}» буде видалено разом із підзадачами. Дію не можна скасувати.`}
        onConfirm={() => deleting && deleteTask.mutate(deleting.id)}
        onCancel={() => setDeleting(null)}
        loading={deleteTask.isPending}
      />
    </div>
  );
}