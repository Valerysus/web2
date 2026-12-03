import { useMutation, useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Brain, Database, RefreshCw, Sparkles } from 'lucide-react';
import { aiApi } from '@/api/endpoints';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonRows } from '@/components/ui/Skeleton';
import { useToast } from '@/hooks/useToast';
import { formatDay } from '@/lib/utils';

const KIND_LABELS: Record<string, string> = {
  DIARY_SYNTHESIS: 'Синтез щоденника',
  OVERLOAD: 'Перевантаження',
  MEDIA_TASTE: 'Смаки в медіа',
  NOTE_LINKS: 'Зв\'язки конспектів',
};

export function InsightsPage() {
  const { notify } = useToast();

  const { data: insights = [], isLoading } = useQuery({
    queryKey: ['insights'],
    queryFn: aiApi.insights,
  });

  const reindex = useMutation({
    mutationFn: aiApi.reindex,
    onSuccess: (result) => notify(`Переіндексовано конспектів: ${result.updated}`, 'success'),
    onError: (error: Error) => notify(error.message, 'error'),
  });

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Архів інсайтів</h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Збережені висновки ШІ, які ви підтвердили
          </p>
        </div>
        <Button variant="secondary" onClick={() => reindex.mutate()} loading={reindex.isPending}>
          <RefreshCw className="h-4 w-4" /> Переіндексувати конспекти
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <div className="flex items-center gap-2 text-accent-600 dark:text-accent-300">
            <Brain className="h-4 w-4" />
            <p className="text-[11px] font-medium uppercase tracking-wide">Людиноцентричність</p>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
            ШІ лише пропонує чернетки. Жодна зміна в розкладі, конспектах чи оцінках не
            застосовується без вашого підтвердження.
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
            <Database className="h-4 w-4" />
            <p className="text-[11px] font-medium uppercase tracking-wide">Кешування</p>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
            Тести, TL;DR і картки зберігаються за хешем вмісту. Повторні запити до моделі не
            виконуються — економія токенів і часу.
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
            <Sparkles className="h-4 w-4" />
            <p className="text-[11px] font-medium uppercase tracking-wide">Автономність</p>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
            Без ключа ШІ-функції працюють на локальних евристиках. Планувальник, щоденник,
            конспекти й медіатека — повністю функціональні.
          </p>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Збережені інсайти"
          subtitle={`${insights.length} записів`}
          action={
            <Link to="/diary" className="text-xs font-medium text-accent-600 hover:underline dark:text-accent-400">
              Створити новий
            </Link>
          }
        />

        {isLoading ? (
          <SkeletonRows rows={4} />
        ) : insights.length === 0 ? (
          <EmptyState
            icon={Brain}
            title="Архів порожній"
            description="Проаналізуйте щоденник або тиждень у календарі та збережіть висновки, які хочете пам'ятати."
            action={
              <Link to="/diary" className="btn-primary text-xs">
                До щоденника
              </Link>
            }
          />
        ) : (
          <div className="space-y-2">
            {insights.map((insight) => {
              let parsed: Record<string, unknown> | null = null;
              try {
                parsed = JSON.parse(insight.content) as Record<string, unknown>;
              } catch {
                parsed = null;
              }

              return (
                <div
                  key={insight.id}
                  className="rounded-xl border border-slate-200/70 px-3.5 py-3 dark:border-white/10"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge tone="accent">{KIND_LABELS[insight.kind] ?? insight.kind}</Badge>
                      <p className="text-xs font-medium text-slate-800 dark:text-slate-100">{insight.title}</p>
                    </div>
                    <span className="text-[10px] text-slate-400">{formatDay(insight.createdAt, 'd MMM yyyy')}</span>
                  </div>

                  {parsed && typeof parsed.summary === 'string' && (
                    <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                      {parsed.summary}
                    </p>
                  )}

                  {parsed &&
                    (['patterns', 'recommendations', 'fatigueFactors'] as const).map((key) => {
                      const value = parsed?.[key];
                      if (!Array.isArray(value) || value.length === 0) return null;
                      return (
                        <ul key={key} className="mt-1.5 space-y-0.5">
                          {value.slice(0, 3).map((item, index) => (
                            <li key={index} className="text-[10px] text-slate-500 dark:text-slate-400">
                              • {String(item)}
                            </li>
                          ))}
                        </ul>
                      );
                    })}
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}