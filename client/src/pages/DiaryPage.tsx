import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format, parseISO, subDays } from 'date-fns';
import { uk } from 'date-fns/locale';
import { useSearchParams } from 'react-router-dom';
import { Battery, Flame, NotebookPen, Save, Sparkles, Trash2 } from 'lucide-react';
import { aiApi, diaryApi } from '@/api/endpoints';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonRows } from '@/components/ui/Skeleton';
import { AiDraftPanel } from '@/components/ai/AiDraftPanel';
import { AiErrorNotice } from '@/components/ai/AiErrorNotice';
import { useToast } from '@/hooks/useToast';
import { ENERGY_LABELS, MOOD_LABELS, cn, formatRelativeDay, toDayKey } from '@/lib/utils';
import type { DiarySynthesis } from '@/types';

const MOOD_EMOJI = ['😞', '😕', '😐', '🙂', '😄'];

export function DiaryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { notify } = useToast();

  const initialDate = searchParams.get('date') ?? toDayKey(new Date());
  const [date, setDate] = useState(initialDate);
  const [content, setContent] = useState('');
  const [mood, setMood] = useState<number | null>(null);
  const [energy, setEnergy] = useState<number | null>(null);
  const [summary, setSummary] = useState('');
  const [tomorrowPlan, setTomorrowPlan] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [question, setQuestion] = useState('Які патерни продуктивності та чинники втоми видно за останні два тижні?');
  const [synthesis, setSynthesis] = useState<{ data: DiarySynthesis; source: string; warning?: string } | null>(null);

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ['diary'],
    queryFn: () => diaryApi.list({ limit: 60 }),
  });

  const { data: streak } = useQuery({ queryKey: ['diary-streak'], queryFn: diaryApi.streak });

  const currentEntry = useMemo(
    () => entries.find((entry) => entry.date === date) ?? null,
    [entries, date],
  );

  useEffect(() => {
    if (currentEntry) {
      setContent(currentEntry.content);
      setMood(currentEntry.mood);
      setEnergy(currentEntry.energy);
      setSummary(currentEntry.summary ?? '');
      setTomorrowPlan(currentEntry.tomorrowPlan ?? '');
      setTagsInput(currentEntry.tags.join(', '));
    } else {
      setContent('');
      setMood(null);
      setEnergy(null);
      setSummary('');
      setTomorrowPlan('');
      setTagsInput('');
    }
  }, [currentEntry, date]);

  const saveEntry = useMutation({
    mutationFn: () =>
      diaryApi.save({
        date,
        content,
        mood,
        energy,
        summary: summary || null,
        tomorrowPlan: tomorrowPlan || null,
        tags: tagsInput
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['diary'] });
      void queryClient.invalidateQueries({ queryKey: ['diary-streak'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      notify('Запис збережено', 'success');
    },
    onError: (error: Error) => notify(error.message, 'error'),
  });

  const deleteEntry = useMutation({
    mutationFn: (id: string) => diaryApi.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['diary'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      notify('Запис видалено', 'success');
    },
    onError: (error: Error) => notify(error.message, 'error'),
  });

  const synthesize = useMutation({
    mutationFn: () => aiApi.diarySynthesis({ question, days: 14 }),
    onSuccess: (result) => setSynthesis({ data: result.data, source: result.source, warning: result.warning }),
    onError: (error: Error) => notify(error.message, 'error'),
  });

  const saveInsight = useMutation({
    mutationFn: () =>
      aiApi.saveInsight({
        kind: 'DIARY_SYNTHESIS',
        title: `Синтез щоденника — ${format(new Date(), 'd MMM yyyy', { locale: uk })}`,
        content: synthesis?.data,
      }),
    onSuccess: () => {
      notify('Інсайт збережено в архів', 'success');
      setSynthesis(null);
    },
    onError: (error: Error) => notify(error.message, 'error'),
  });

  const last14 = useMemo(
    () => Array.from({ length: 14 }, (_, index) => subDays(new Date(), 13 - index)),
    [],
  );

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Щоденник</h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Фіксуйте настрій, енергію та підсумки — ШІ знайде патерни
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="accent">
            <Flame className="h-3 w-3" /> Стрік: {streak?.streakDays ?? 0} дн
          </Badge>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <Card>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={date}
                  onChange={(event) => {
                    setDate(event.target.value);
                    setSearchParams({ date: event.target.value });
                  }}
                  className="input w-auto py-2 text-xs"
                />
                <span className="text-xs text-slate-500">{formatRelativeDay(date)}</span>
              </div>
              {currentEntry && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => deleteEntry.mutate(currentEntry.id)}
                  loading={deleteEntry.isPending}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Видалити
                </Button>
              )}
            </div>

            <div className="space-y-4">
              <div>
                <label className="label" htmlFor="diary-content">
                  Запис дня
                </label>
                <textarea
                  id="diary-content"
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  className="input min-h-[180px] resize-y leading-relaxed"
                  placeholder="Що сьогодні було важливим? Що вдалося, що виснажило?"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <span className="label">Настрій</span>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setMood(mood === value ? null : value)}
                        className={cn(
                          'flex flex-1 flex-col items-center gap-0.5 rounded-xl border py-2 text-[10px] transition',
                          mood === value
                            ? 'border-accent-400 bg-accent-500/10 text-accent-700 dark:text-accent-300'
                            : 'border-slate-200 text-slate-500 hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5',
                        )}
                      >
                        <span className="text-base">{MOOD_EMOJI[value - 1]}</span>
                        {MOOD_LABELS[value]}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="label">Енергія</span>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setEnergy(energy === value ? null : value)}
                        className={cn(
                          'flex flex-1 flex-col items-center gap-0.5 rounded-xl border py-2 text-[10px] transition',
                          energy === value
                            ? 'border-emerald-400 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                            : 'border-slate-200 text-slate-500 hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5',
                        )}
                      >
                        <Battery className="h-4 w-4" />
                        {ENERGY_LABELS[value]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="diary-summary">
                    Підсумок дня
                  </label>
                  <input
                    id="diary-summary"
                    value={summary}
                    onChange={(event) => setSummary(event.target.value)}
                    className="input"
                    placeholder="Одне речення про день"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="diary-tags">
                    Теги (через кому)
                  </label>
                  <input
                    id="diary-tags"
                    value={tagsInput}
                    onChange={(event) => setTagsInput(event.target.value)}
                    className="input"
                    placeholder="фокус, втома, прогулянка"
                  />
                </div>
              </div>

              <div>
                <label className="label" htmlFor="diary-tomorrow">
                  Плани на завтра
                </label>
                <textarea
                  id="diary-tomorrow"
                  value={tomorrowPlan}
                  onChange={(event) => setTomorrowPlan(event.target.value)}
                  className="input min-h-[70px] resize-y"
                  placeholder="Що хочете зробити першим?"
                />
              </div>

              <div className="flex justify-end">
                <Button onClick={() => saveEntry.mutate()} loading={saveEntry.isPending}>
                  <Save className="h-4 w-4" /> Зберегти запис
                </Button>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Синтез інсайтів"
              subtitle="ШІ проаналізує записи за 14 днів і запропонує висновки"
            />
            <div className="space-y-3">
              <textarea
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                className="input min-h-[64px] resize-y text-xs"
                placeholder="Що хочете дізнатися про свої патерни?"
              />
              <Button
                variant="secondary"
                size="sm"
                onClick={() => synthesize.mutate()}
                loading={synthesize.isPending}
              >
                <Sparkles className="h-3.5 w-3.5" /> Проаналізувати щоденник
              </Button>

              {synthesize.isError && (
                <AiErrorNotice
                  message={synthesize.error instanceof Error ? synthesize.error.message : 'Помилка аналізу'}
                />
              )}

              {synthesis && (
                <AiDraftPanel
                  title="Синтез щоденника"
                  source={synthesis.source as 'model' | 'cache' | 'fallback'}
                  warning={synthesis.warning}
                  onAccept={() => saveInsight.mutate()}
                  onReject={() => setSynthesis(null)}
                  onRegenerate={() => synthesize.mutate()}
                  acceptLabel="Зберегти в архів інсайтів"
                  busy={saveInsight.isPending}
                >
                  <p className="text-xs leading-relaxed">{synthesis.data.summary}</p>

                  {[
                    { title: 'Патерни', items: synthesis.data.patterns, tone: 'accent' as const },
                    { title: 'Чинники втоми', items: synthesis.data.fatigueFactors, tone: 'warning' as const },
                    { title: 'Прогрес у звичках', items: synthesis.data.habitProgress, tone: 'success' as const },
                    { title: 'Рекомендації', items: synthesis.data.recommendations, tone: 'info' as const },
                  ]
                    .filter((section) => section.items.length > 0)
                    .map((section) => (
                      <div key={section.title}>
                        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                          {section.title}
                        </p>
                        <ul className="space-y-1">
                          {section.items.map((item, index) => (
                            <li key={index} className="rounded-lg bg-white/70 px-3 py-1.5 text-[11px] dark:bg-white/5">
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                </AiDraftPanel>
              )}
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Останні 14 днів" subtitle="Натисніть, щоб відкрити запис" />
            <div className="grid grid-cols-7 gap-1.5">
              {last14.map((day) => {
                const key = toDayKey(day);
                const entry = entries.find((item) => item.date === key);
                const isSelected = key === date;

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setDate(key);
                      setSearchParams({ date: key });
                    }}
                    title={entry ? `${key}: настрій ${entry.mood ?? '—'}, енергія ${entry.energy ?? '—'}` : key}
                    className={cn(
                      'flex aspect-square flex-col items-center justify-center rounded-lg text-[10px] transition',
                      isSelected
                        ? 'bg-accent-500 text-white'
                        : entry
                          ? 'bg-accent-500/15 text-accent-700 hover:bg-accent-500/25 dark:text-accent-300'
                          : 'bg-slate-100 text-slate-400 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10',
                    )}
                  >
                    <span className="font-medium">{format(day, 'd')}</span>
                    {entry?.mood && <span className="text-[9px]">{MOOD_EMOJI[entry.mood - 1]}</span>}
                  </button>
                );
              })}
            </div>
          </Card>

          <Card>
            <CardHeader title="Історія" subtitle={`${entries.length} записів`} />
            {isLoading ? (
              <SkeletonRows rows={4} />
            ) : entries.length === 0 ? (
              <EmptyState
                icon={NotebookPen}
                title="Ще немає записів"
                description="Почніть із сьогоднішнього дня — навіть 2–3 речення дадуть матеріал для аналізу."
              />
            ) : (
              <ul className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
                {entries.map((entry) => (
                  <li key={entry.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setDate(entry.date);
                        setSearchParams({ date: entry.date });
                      }}
                      className={cn(
                        'w-full rounded-xl px-3 py-2 text-left transition',
                        entry.date === date
                          ? 'bg-accent-500/10'
                          : 'hover:bg-slate-50 dark:hover:bg-white/5',
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-medium text-slate-700 dark:text-slate-200">
                          {format(parseISO(entry.date), 'd MMM, EEEE', { locale: uk })}
                        </span>
                        <div className="flex gap-1">
                          {entry.mood && <span className="text-[10px]">{MOOD_EMOJI[entry.mood - 1]}</span>}
                          {entry.energy && (
                            <span className="text-[10px] text-slate-400">⚡{entry.energy}</span>
                          )}
                        </div>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">
                        {entry.summary || entry.content || 'Порожній запис'}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}