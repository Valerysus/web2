import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Layers, Plus, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import { flashcardsApi } from '@/api/endpoints';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonRows } from '@/components/ui/Skeleton';
import { useToast } from '@/hooks/useToast';
import { cn, formatDay } from '@/lib/utils';
import type { Flashcard } from '@/types';

const QUALITY_OPTIONS = [
  { value: 0, label: 'Не пам\'ятаю', tone: 'bg-rose-500/10 text-rose-600 dark:text-rose-400' },
  { value: 2, label: 'Важко', tone: 'bg-amber-500/10 text-amber-600 dark:text-amber-400' },
  { value: 4, label: 'Добре', tone: 'bg-sky-500/10 text-sky-600 dark:text-sky-400' },
  { value: 5, label: 'Легко', tone: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' },
];

export function FlashcardsPage() {
  const queryClient = useQueryClient();
  const { notify } = useToast();

  const [filter, setFilter] = useState<'due' | 'all'>('due');
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');

  const { data: cards = [], isLoading } = useQuery({
    queryKey: ['flashcards', filter],
    queryFn: () => flashcardsApi.list(filter),
  });

  const { data: stats } = useQuery({ queryKey: ['flashcards-stats'], queryFn: flashcardsApi.stats });

  const current: Flashcard | undefined = cards[index];

  const review = useMutation({
    mutationFn: ({ id, quality }: { id: string; quality: number }) => flashcardsApi.review(id, quality),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: ['flashcards'] });
      void queryClient.invalidateQueries({ queryKey: ['flashcards-stats'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setFlipped(false);
      setIndex((currentIndex) => Math.min(currentIndex, Math.max(0, cards.length - 2)));
      notify(`Наступне повторення: ${formatDay(result.dueDate, 'd MMM')}`, 'success');
    },
    onError: (error: Error) => notify(error.message, 'error'),
  });

  const create = useMutation({
    mutationFn: () => flashcardsApi.create([{ front, back }]),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['flashcards'] });
      void queryClient.invalidateQueries({ queryKey: ['flashcards-stats'] });
      setCreateOpen(false);
      setFront('');
      setBack('');
      notify('Картку створено', 'success');
    },
    onError: (error: Error) => notify(error.message, 'error'),
  });

  const remove = useMutation({
    mutationFn: (id: string) => flashcardsApi.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['flashcards'] });
      void queryClient.invalidateQueries({ queryKey: ['flashcards-stats'] });
      setIndex(0);
      notify('Картку видалено', 'success');
    },
    onError: (error: Error) => notify(error.message, 'error'),
  });

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Інтервальне повторення</h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Алгоритм SM-2: оцінюйте пригадування, інтервали підлаштуються автоматично
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" /> Нова картка
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: 'Усього карток', value: stats?.total ?? 0, tone: 'accent' as const },
          { label: 'До повторення сьогодні', value: stats?.due ?? 0, tone: 'warning' as const },
          { label: 'Засвоєно (3+ повторення)', value: stats?.learned ?? 0, tone: 'success' as const },
        ].map((item) => (
          <Card key={item.label} className="p-4">
            <p className="text-[11px] uppercase tracking-wide text-slate-500">{item.label}</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900 dark:text-white">{item.value}</p>
            <Badge tone={item.tone} className="mt-2">
              {item.tone === 'warning' ? 'потребує уваги' : item.tone === 'success' ? 'прогрес' : 'база'}
            </Badge>
          </Card>
        ))}
      </div>

      <div className="flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-white/5 sm:w-fit">
        {(['due', 'all'] as const).map((mode) => (
          <button
            key={mode}
            type="button"
            onClick={() => {
              setFilter(mode);
              setIndex(0);
              setFlipped(false);
            }}
            className={cn(
              'flex-1 rounded-lg px-3 py-1.5 text-xs font-medium transition sm:flex-none',
              filter === mode
                ? 'bg-white text-slate-900 shadow-sm dark:bg-white/10 dark:text-white'
                : 'text-slate-500 dark:text-slate-400',
            )}
          >
            {mode === 'due' ? 'До повторення' : 'Усі картки'}
          </button>
        ))}
      </div>

      {isLoading ? (
        <Card>
          <SkeletonRows rows={3} />
        </Card>
      ) : cards.length === 0 ? (
        <EmptyState
          icon={Layers}
          title={filter === 'due' ? 'На сьогодні все повторено' : 'Карток ще немає'}
          description={
            filter === 'due'
              ? 'Поверніться завтра або згенеруйте картки з конспекту в розділі «Навчання».'
              : 'Створіть картку вручну або згенеруйте набір із конспекту через ШІ.'
          }
          action={
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" /> Створити картку
            </Button>
          }
        />
      ) : (
        <div className="mx-auto max-w-2xl space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>
              Картка {index + 1} з {cards.length}
            </span>
            {current && (
              <span>
                інтервал {current.intervalDays} дн · EF {current.easeFactor.toFixed(2)}
              </span>
            )}
          </div>

          {current && (
            <button
              type="button"
              onClick={() => setFlipped((value) => !value)}
              className="card flex min-h-[240px] w-full flex-col items-center justify-center gap-3 p-8 text-center transition hover:shadow-soft-lg"
            >
              <span className="chip bg-accent-500/10 text-[10px] text-accent-700 dark:text-accent-300">
                {flipped ? 'Відповідь' : 'Питання'}
              </span>
              <p className="text-base font-medium leading-relaxed text-slate-900 dark:text-white">
                {flipped ? current.back : current.front}
              </p>
              {current.noteTitle && (
                <p className="text-[10px] text-slate-400">з конспекту «{current.noteTitle}»</p>
              )}
              <span className="mt-2 inline-flex items-center gap-1 text-[10px] text-slate-400">
                <RotateCcw className="h-3 w-3" /> натисніть, щоб перегорнути
              </span>
            </button>
          )}

          {flipped ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {QUALITY_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => current && review.mutate({ id: current.id, quality: option.value })}
                  disabled={review.isPending}
                  className={cn(
                    'rounded-xl px-3 py-2.5 text-xs font-medium transition hover:opacity-80 disabled:opacity-50',
                    option.tone,
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex justify-center gap-2">
              <Button variant="secondary" onClick={() => setFlipped(true)}>
                Показати відповідь
              </Button>
              <Button
                variant="ghost"
                onClick={() => current && remove.mutate(current.id)}
                loading={remove.isPending}
              >
                <Trash2 className="h-3.5 w-3.5" /> Видалити
              </Button>
            </div>
          )}

          <div className="flex justify-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setIndex((value) => Math.max(0, value - 1));
                setFlipped(false);
              }}
              disabled={index === 0}
            >
              Попередня
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setIndex((value) => Math.min(cards.length - 1, value + 1));
                setFlipped(false);
              }}
              disabled={index >= cards.length - 1}
            >
              Наступна
            </Button>
          </div>
        </div>
      )}

      <Card>
        <CardHeader title="Як працює SM-2" subtitle="Коротко про алгоритм" />
        <ul className="space-y-1.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
          <li>• «Не пам'ятаю» — серія обнуляється, картка повертається сьогодні ж.</li>
          <li>• «Важко» — інтервал зростає повільно, складність (ease factor) знижується.</li>
          <li>• «Добре» / «Легко» — інтервал множиться на ease factor (від 1.3 до 2.8).</li>
          <li>• Перші два успішні повторення: 1 день, потім 6 днів.</li>
        </ul>
      </Card>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Нова картка"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Скасувати
            </Button>
            <Button
              onClick={() => create.mutate()}
              loading={create.isPending}
              disabled={!front.trim() || !back.trim()}
            >
              Створити
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <label className="label" htmlFor="card-front">
              Питання *
            </label>
            <textarea
              id="card-front"
              value={front}
              onChange={(event) => setFront(event.target.value)}
              className="input min-h-[70px] resize-y"
              placeholder="Що таке транзитивна залежність?"
              autoFocus
            />
          </div>
          <div>
            <label className="label" htmlFor="card-back">
              Відповідь *
            </label>
            <textarea
              id="card-back"
              value={back}
              onChange={(event) => setBack(event.target.value)}
              className="input min-h-[90px] resize-y"
              placeholder="Ситуація, коли неключовий атрибут залежить від іншого неключового…"
            />
          </div>
          <p className="flex items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-slate-500 dark:bg-white/5">
            <Sparkles className="h-3 w-3" /> Картка одразу потрапить у чергу повторення.
          </p>
        </div>
      </Modal>
    </div>
  );
}