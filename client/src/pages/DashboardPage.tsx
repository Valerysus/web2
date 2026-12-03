import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clapperboard,
  Flame,
  Gauge,
  Layers,
  ListChecks,
  NotebookPen,
  Sparkles,
} from 'lucide-react';
import { dashboardApi } from '@/api/endpoints';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { SkeletonCard, SkeletonRows } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { WeekLoadChart } from '@/components/charts/WeekLoadChart';
import { StatusDonut } from '@/components/charts/StatusDonut';
import { ActivityHeatmap } from '@/components/charts/ActivityHeatmap';
import { PriorityBars } from '@/components/charts/PriorityBars';
import {
  MEDIA_TYPE_LABELS,
  PRIORITY_LABELS,
  STATUS_LABELS,
  cn,
  formatRelativeDay,
  priorityTone,
  statusTone,
} from '@/lib/utils';

export function DashboardPage() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['dashboard'],
    queryFn: dashboardApi.get,
  });

  if (isLoading) {
    return (
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <SkeletonCard key={index} />
          ))}
        </div>
        <div className="grid min-w-0 gap-4 lg:grid-cols-3">
          <Card className="min-w-0 lg:col-span-2">
            <SkeletonRows rows={4} />
          </Card>
          <Card>
            <SkeletonRows rows={4} />
          </Card>
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <EmptyState
        icon={AlertTriangle}
        title="Не вдалося завантажити дашборд"
        description={error instanceof Error ? error.message : 'Спробуйте оновити сторінку'}
      />
    );
  }

  const { kpi } = data;
  const loadTone = kpi.weekLoadPercent > 100 ? 'danger' : kpi.weekLoadPercent > 80 ? 'warning' : 'success';

  const kpis = [
    {
      label: 'Задач на сьогодні',
      value: `${kpi.todayDone}/${kpi.todayTasks}`,
      hint: kpi.todayTasks ? `${Math.round((kpi.todayDone / kpi.todayTasks) * 100)}% виконано` : 'Немає задач',
      icon: ListChecks,
      tone: 'accent' as const,
      href: '/tasks',
    },
    {
      label: 'Прострочено',
      value: String(kpi.overdue),
      hint: kpi.overdue ? 'Потребує уваги' : 'Усе під контролем',
      icon: AlertTriangle,
      tone: kpi.overdue ? ('danger' as const) : ('success' as const),
      href: '/tasks?overdue=true',
    },
    {
      label: 'Навантаження тижня',
      value: `${kpi.weekLoadPercent}%`,
      hint: kpi.weekLoadPercent > 100 ? 'Вище місткості' : 'У межах норми',
      icon: Gauge,
      tone: loadTone as 'success' | 'warning' | 'danger',
      href: '/calendar',
    },
    {
      label: 'Стрік щоденника',
      value: `${kpi.streakDays} дн`,
      hint: kpi.streakDays > 1 ? 'Продовжуйте серію' : 'Зробіть перший запис',
      icon: Flame,
      tone: 'accent' as const,
      href: '/diary',
    },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Огляд дня</h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Баланс навчання та відновлення — у реальному часі
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/insights" className="btn-secondary text-xs">
            <Sparkles className="h-3.5 w-3.5" /> ШІ-інсайти
          </Link>
          <Link to="/flashcards" className="btn-secondary text-xs">
            <Layers className="h-3.5 w-3.5" /> Картки до повторення: {kpi.dueFlashcards}
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((item) => (
          <Link key={item.label} to={item.href} className="card card-hover group p-5">
            <div className="flex items-start justify-between">
              <span
                className={cn(
                  'flex h-9 w-9 items-center justify-center rounded-xl',
                  item.tone === 'danger'
                    ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                    : item.tone === 'warning'
                      ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                      : item.tone === 'success'
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                        : 'bg-accent-500/10 text-accent-600 dark:text-accent-300',
                )}
              >
                <item.icon className="h-4.5 w-4.5" />
              </span>
              <ArrowUpRight className="h-4 w-4 text-slate-300 transition group-hover:text-accent-500 dark:text-slate-600" />
            </div>
            <p className="mt-3.5 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              {item.value}
            </p>
            <p className="mt-0.5 text-xs font-medium text-slate-600 dark:text-slate-300">{item.label}</p>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{item.hint}</p>
          </Link>
        ))}
      </div>

      <div className="grid min-w-0 gap-4 lg:grid-cols-3">
        <Card className="min-w-0 lg:col-span-2">
          <CardHeader
            title="Навантаження тижня"
            subtitle="Заплановані години проти реальної місткості (4 год/день)"
            action={
              <div className="flex items-center gap-3 text-[10px] text-slate-500">
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-accent-500" /> заплановано
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" /> виконано
                </span>
              </div>
            }
          />
          <WeekLoadChart data={data.weekLoad} />
        </Card>

        <Card>
          <CardHeader title="Статуси задач" subtitle="Розподіл усіх задач" />
          <StatusDonut data={data.statusBreakdown} />
          <div className="mt-3 space-y-1.5">
            {data.statusBreakdown.map((item) => (
              <div key={item.status} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <span
                    className={cn(
                      'h-2 w-2 rounded-full',
                      item.status === 'DONE'
                        ? 'bg-emerald-500'
                        : item.status === 'IN_PROGRESS'
                          ? 'bg-amber-500'
                          : 'bg-slate-400',
                    )}
                  />
                  {STATUS_LABELS[item.status]}
                </span>
                <span className="font-medium text-slate-800 dark:text-slate-100">{item.count}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid min-w-0 gap-4 lg:grid-cols-3">
        <Card className="min-w-0 lg:col-span-2">
          <CardHeader
            title="Найближчі дедлайни"
            subtitle="Задачі, які потребують уваги"
            action={
              <Link to="/tasks" className="text-xs font-medium text-accent-600 hover:underline dark:text-accent-400">
                Усі задачі
              </Link>
            }
          />

          {data.upcoming.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="Немає активних задач"
              description="Створіть першу задачу — і дашборд покаже навантаження та дедлайни."
              action={
                <Link to="/tasks" className="btn-primary text-xs">
                  Створити задачу
                </Link>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr className="text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    <th className="pb-2 font-medium">Задача</th>
                    <th className="pb-2 font-medium">Категорія</th>
                    <th className="pb-2 font-medium">Дедлайн</th>
                    <th className="pb-2 font-medium">Пріоритет</th>
                    <th className="pb-2 font-medium">Статус</th>
                  </tr>
                </thead>
                <tbody>
                  {data.upcoming.map((task) => (
                    <tr
                      key={task.id}
                      className="border-t border-slate-100 transition hover:bg-slate-50/70 dark:border-white/5 dark:hover:bg-white/[0.03]"
                    >
                      <td className="py-2.5 pr-3">
                        <Link
                          to={`/tasks?task=${task.id}`}
                          className="font-medium text-slate-800 hover:text-accent-600 dark:text-slate-100 dark:hover:text-accent-300"
                        >
                          {task.title}
                        </Link>
                        {task.progress > 0 && (
                          <div className="mt-1 flex items-center gap-2">
                            <ProgressBar value={task.progress} className="max-w-[110px]" />
                            <span className="text-[10px] text-slate-500">{task.progress}%</span>
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 pr-3">
                        {task.categoryName ? (
                          <span className="chip bg-slate-500/10 text-[10px] text-slate-600 dark:text-slate-300">
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ background: task.categoryColor ?? '#94a3b8' }}
                            />
                            {task.categoryName}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3 text-xs text-slate-600 dark:text-slate-300">
                        {formatRelativeDay(task.dueDate)}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className={cn('chip text-[10px]', priorityTone(task.priority))}>
                          {PRIORITY_LABELS[task.priority]}
                        </span>
                      </td>
                      <td className="py-2.5">
                        <span className={cn('chip text-[10px]', statusTone(task.status))}>
                          {STATUS_LABELS[task.status]}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="min-w-0 space-y-4">
          <Card>
            <CardHeader title="Активність" subtitle="Останні 14 днів" />
            <ActivityHeatmap data={data.activity} />
            <div className="mt-3 flex items-center gap-3 text-[10px] text-slate-500">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-sm bg-accent-500" /> завершені задачі
              </span>
              <span className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> запис у щоденнику
              </span>
            </div>
          </Card>

          <Card>
            <CardHeader title="Пріоритети" subtitle="Активні задачі" />
            <PriorityBars data={data.priorityBreakdown} />
          </Card>
        </div>
      </div>

      <div className="grid min-w-0 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader
            title="Щоденник"
            subtitle="Останні записи"
            action={
              <Link to="/diary" className="text-xs font-medium text-accent-600 hover:underline dark:text-accent-400">
                Відкрити
              </Link>
            }
          />
          {data.recentDiary.length === 0 ? (
            <EmptyState
              icon={NotebookPen}
              title="Щоденник порожній"
              description="Записи допомагають ШІ знаходити патерни продуктивності."
              action={
                <Link to="/diary" className="btn-primary text-xs">
                  Зробити запис
                </Link>
              }
            />
          ) : (
            <ul className="space-y-3">
              {data.recentDiary.map((entry) => (
                <li key={entry.date} className="rounded-xl bg-slate-50/80 p-3 dark:bg-white/[0.03]">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                      {formatRelativeDay(entry.date)}
                    </span>
                    <div className="flex gap-1">
                      {entry.mood && <Badge tone="accent">настрій {entry.mood}/5</Badge>}
                      {entry.energy && <Badge tone="info">енергія {entry.energy}/5</Badge>}
                    </div>
                  </div>
                  <p className="line-clamp-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                    {entry.excerpt}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader
            title="У процесі"
            subtitle="Медіатека"
            action={
              <Link to="/media" className="text-xs font-medium text-accent-600 hover:underline dark:text-accent-400">
                Відкрити
              </Link>
            }
          />
          {data.mediaInProgress.length === 0 ? (
            <EmptyState
              icon={Clapperboard}
              title="Немає активного відпочинку"
              description="Додайте фільм, книгу чи гру — і платформа підкаже, коли відпочити."
              action={
                <Link to="/media" className="btn-primary text-xs">
                  Додати медіа
                </Link>
              }
            />
          ) : (
            <ul className="space-y-2">
              {data.mediaInProgress.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between rounded-xl bg-slate-50/80 px-3 py-2.5 dark:bg-white/[0.03]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-slate-800 dark:text-slate-100">{item.title}</p>
                    <p className="text-[10px] text-slate-500">{MEDIA_TYPE_LABELS[item.type]}</p>
                  </div>
                  {item.rating && <Badge tone="warning">{item.rating}/10</Badge>}
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title="Швидкі дії" subtitle="Перейти до модулів" />
          <div className="grid grid-cols-2 gap-2">
            {[
              { to: '/tasks', label: 'Задачі', icon: ListChecks },
              { to: '/calendar', label: 'Календар', icon: CalendarClock },
              { to: '/study', label: 'Конспекти', icon: BookOpen },
              { to: '/flashcards', label: 'Картки', icon: Layers },
            ].map((action) => (
              <Link
                key={action.to}
                to={action.to}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-slate-200 px-2 py-3 text-[11px] font-medium text-slate-600 transition hover:border-accent-300 hover:bg-accent-500/5 hover:text-accent-700 dark:border-white/10 dark:text-slate-300 dark:hover:text-accent-300"
              >
                <action.icon className="h-4 w-4" />
                {action.label}
              </Link>
            ))}
          </div>

          <div className="mt-4 rounded-xl bg-accent-500/5 p-3">
            <p className="text-[11px] font-medium text-accent-700 dark:text-accent-300">Фокус сьогодні</p>
            <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">
              {Math.floor(kpi.focusMinutesToday / 60)} год {kpi.focusMinutesToday % 60} хв
            </p>
            <p className="text-[10px] text-slate-500">за фактичним часом завершених задач</p>
          </div>
        </Card>
      </div>
    </div>
  );
}