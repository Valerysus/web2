import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BookOpen,
  Clapperboard,
  Film,
  Gamepad2,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  Tv,
} from 'lucide-react';
import { aiApi, mediaApi } from '@/api/endpoints';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonRows } from '@/components/ui/Skeleton';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { AiDraftPanel } from '@/components/ai/AiDraftPanel';
import { AiErrorNotice } from '@/components/ai/AiErrorNotice';
import { useToast } from '@/hooks/useToast';
import {
  MEDIA_FORMAT_LABELS,
  MEDIA_TYPE_LABELS,
  STATUS_LABELS,
  cn,
  formatMinutes,
} from '@/lib/utils';
import type { MediaItem, MediaRecommendation, MediaType } from '@/types';

const TYPE_ICONS: Record<MediaType, typeof Film> = {
  MOVIE: Film,
  BOOK: BookOpen,
  GAME: Gamepad2,
  VIDEO: Tv,
};

const MOODS = [
  { value: 'TIRED', label: 'Втома' },
  { value: 'ENERGISED', label: 'Бадьорість' },
  { value: 'STRESSED', label: 'Стрес' },
  { value: 'CURIOUS', label: 'Цікавість' },
  { value: 'BORED', label: 'Нудьга' },
];

const TONES = [
  { value: 'LIGHT', label: 'Легкий' },
  { value: 'DEEP', label: 'Глибокий' },
  { value: 'FUN', label: 'Веселий' },
  { value: 'CALM', label: 'Спокійний' },
];

interface MediaFormValues {
  type: MediaType;
  title: string;
  creator: string;
  coverUrl: string;
  status: string;
  rating: string;
  review: string;
  tags: string;
  format: string;
  minutesEstimate: string;
}

const EMPTY_FORM: MediaFormValues = {
  type: 'MOVIE',
  title: '',
  creator: '',
  coverUrl: '',
  status: 'PLANNED',
  rating: '',
  review: '',
  tags: '',
  format: 'PASSIVE',
  minutesEstimate: '',
};

export function MediaPage() {
  const queryClient = useQueryClient();
  const { notify } = useToast();

  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('createdAt');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MediaItem | null>(null);
  const [form, setForm] = useState<MediaFormValues>(EMPTY_FORM);
  const [deleting, setDeleting] = useState<MediaItem | null>(null);

  const [recommendOpen, setRecommendOpen] = useState(false);
  const [mood, setMood] = useState('TIRED');
  const [tone, setTone] = useState('LIGHT');
  const [availableMinutes, setAvailableMinutes] = useState(90);
  const [recommendation, setRecommendation] = useState<{
    data: MediaRecommendation;
    source: string;
    warning?: string;
  } | null>(null);

  const filters = useMemo(
    () => ({
      ...(type ? { type } : {}),
      ...(status ? { status } : {}),
      ...(search.trim() ? { search: search.trim() } : {}),
      sort,
      order: sort === 'title' ? 'asc' : 'desc',
    }),
    [type, status, search, sort],
  );

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['media', filters],
    queryFn: () => mediaApi.list(filters),
  });

  const { data: stats } = useQuery({ queryKey: ['media-stats'], queryFn: mediaApi.stats });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['media'] });
    void queryClient.invalidateQueries({ queryKey: ['media-stats'] });
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEdit = (item: MediaItem) => {
    setEditing(item);
    setForm({
      type: item.type,
      title: item.title,
      creator: item.creator ?? '',
      coverUrl: item.coverUrl ?? '',
      status: item.status,
      rating: item.rating ? String(item.rating) : '',
      review: item.review ?? '',
      tags: item.tags.join(', '),
      format: item.format,
      minutesEstimate: item.minutesEstimate ? String(item.minutesEstimate) : '',
    });
    setFormOpen(true);
  };

  const payload = () => ({
    type: form.type,
    title: form.title,
    creator: form.creator || null,
    coverUrl: form.coverUrl || null,
    status: form.status,
    rating: form.rating ? Number(form.rating) : null,
    review: form.review || null,
    tags: form.tags
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean),
    format: form.format,
    minutesEstimate: form.minutesEstimate ? Number(form.minutesEstimate) : null,
  });

  const save = useMutation({
    mutationFn: () => (editing ? mediaApi.update(editing.id, payload()) : mediaApi.create(payload())),
    onSuccess: () => {
      invalidate();
      setFormOpen(false);
      notify(editing ? 'Зміни збережено' : 'Додано до медіатеки', 'success');
    },
    onError: (error: Error) => notify(error.message, 'error'),
  });

  const remove = useMutation({
    mutationFn: (id: string) => mediaApi.remove(id),
    onSuccess: () => {
      invalidate();
      setDeleting(null);
      notify('Видалено з медіатеки', 'success');
    },
    onError: (error: Error) => notify(error.message, 'error'),
  });

  const recommend = useMutation({
    mutationFn: () =>
      aiApi.recommendMedia({ mood, availableMinutes, tone, limit: 4 }),
    onSuccess: (result) => {
      setRecommendation({ data: result.data, source: result.source, warning: result.warning });
      setRecommendOpen(false);
    },
    onError: (error: Error) => notify(error.message, 'error'),
  });

  const applyStatus = useMutation({
    mutationFn: ({ id, nextStatus }: { id: string; nextStatus: string }) =>
      mediaApi.update(id, { status: nextStatus }),
    onSuccess: () => {
      invalidate();
      notify('Статус оновлено', 'success');
    },
    onError: (error: Error) => notify(error.message, 'error'),
  });

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Медіатека</h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Фільми, книги, ігри та відео — з власними оцінками й відгуками
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setRecommendOpen(true)}>
            <Sparkles className="h-4 w-4" /> Підібрати під настрій
          </Button>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> Додати
          </Button>
        </div>
      </div>

      {stats && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Card className="p-4">
            <p className="text-[11px] uppercase tracking-wide text-slate-500">Усього</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900 dark:text-white">{stats.total}</p>
          </Card>
          <Card className="p-4">
            <p className="text-[11px] uppercase tracking-wide text-slate-500">У процесі</p>
            <p className="mt-1 text-2xl font-semibold text-slate-900 dark:text-white">{stats.inProgress}</p>
          </Card>
          <Card className="p-4">
            <p className="text-[11px] uppercase tracking-wide text-slate-500">Середня оцінка</p>
            <p className="mt-1 flex items-center gap-1 text-2xl font-semibold text-slate-900 dark:text-white">
              {stats.averageRating ?? '—'}
              {stats.averageRating && <Star className="h-4 w-4 fill-amber-400 text-amber-400" />}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-[11px] uppercase tracking-wide text-slate-500">Баланс форматів</p>
            <div className="mt-1.5 flex gap-1.5">
              {stats.byFormat.map((item) => (
                <Badge key={item.format} tone={item.format === 'ACTIVE' ? 'success' : 'info'}>
                  {MEDIA_FORMAT_LABELS[item.format]}: {item.count}
                </Badge>
              ))}
            </div>
          </Card>
        </div>
      )}

      {recommendation && (
        <AiDraftPanel
          title="Рекомендації під настрій"
          source={recommendation.source as 'model' | 'cache' | 'fallback'}
          warning={recommendation.warning}
          onReject={() => setRecommendation(null)}
          onRegenerate={() => recommend.mutate()}
          busy={recommend.isPending}
        >
          {recommendation.data.tasteProfile.length > 0 && (
            <div>
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Ваш смак
              </p>
              <ul className="space-y-1">
                {recommendation.data.tasteProfile.map((item, index) => (
                  <li key={index} className="rounded-lg bg-white/70 px-3 py-1.5 text-[11px] dark:bg-white/5">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Підбірка</p>
            {recommendation.data.picks.length === 0 ? (
              <p className="text-[11px] text-slate-500">Немає відповідних елементів у медіатеці.</p>
            ) : (
              recommendation.data.picks.map((pick, index) => (
                <div key={index} className="rounded-lg bg-white/70 px-3 py-2 dark:bg-white/5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] font-medium text-slate-800 dark:text-slate-100">
                      {pick.title}
                    </p>
                    <Badge tone="accent">{MEDIA_TYPE_LABELS[pick.type]}</Badge>
                  </div>
                  <p className="mt-0.5 text-[10px] leading-relaxed text-slate-500">{pick.reason}</p>
                  {pick.criteria.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {pick.criteria.map((criterion, criterionIndex) => (
                        <span
                          key={criterionIndex}
                          className="chip bg-slate-500/10 text-[9px] text-slate-600 dark:text-slate-300"
                        >
                          {criterion}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <p className="rounded-lg bg-amber-500/10 px-3 py-2 text-[11px] leading-relaxed text-amber-800 dark:text-amber-300">
            {recommendation.data.balanceNote}
          </p>
        </AiDraftPanel>
      )}

      {recommend.isError && (
        <AiErrorNotice
          message={recommend.error instanceof Error ? recommend.error.message : 'Помилка рекомендацій'}
        />
      )}

      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-2">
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
            value={type}
            onChange={(event) => setType(event.target.value)}
            className="input w-auto py-2 text-xs"
            aria-label="Тип"
          >
            <option value="">Усі типи</option>
            {Object.entries(MEDIA_TYPE_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="input w-auto py-2 text-xs"
            aria-label="Статус"
          >
            <option value="">Усі статуси</option>
            {Object.entries(STATUS_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(event) => setSort(event.target.value)}
            className="input w-auto py-2 text-xs"
            aria-label="Сортування"
          >
            <option value="createdAt">Спочатку нові</option>
            <option value="rating">За оцінкою</option>
            <option value="title">За назвою</option>
          </select>
        </div>
      </Card>

      {isLoading ? (
        <Card>
          <SkeletonRows rows={4} />
        </Card>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Clapperboard}
          title="Медіатека порожня"
          description="Додайте фільм, книгу чи гру. Платформа допоможе балансувати пасивний і активний відпочинок."
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" /> Додати перший елемент
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => {
            const Icon = TYPE_ICONS[item.type];
            return (
              <Card key={item.id} className="card-hover flex flex-col p-0">
                <div className="relative h-36 overflow-hidden rounded-t-card bg-slate-100 dark:bg-white/5">
                  {item.coverUrl ? (
                    <img src={item.coverUrl} alt="" className="h-full w-full object-cover" loading="lazy" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-slate-300 dark:text-slate-600">
                      <Icon className="h-10 w-10" />
                    </div>
                  )}
                  <div className="absolute left-2.5 top-2.5 flex gap-1.5">
                    <span className="chip bg-white/90 text-[10px] text-slate-700 backdrop-blur dark:bg-black/60 dark:text-slate-200">
                      <Icon className="h-3 w-3" /> {MEDIA_TYPE_LABELS[item.type]}
                    </span>
                    <span
                      className={cn(
                        'chip text-[10px] font-medium backdrop-blur',
                        item.status === 'DONE'
                          ? 'bg-emerald-500/90 text-white'
                          : item.status === 'IN_PROGRESS'
                            ? 'bg-amber-500/90 text-white'
                            : 'bg-slate-900/70 text-white',
                      )}
                    >
                      {STATUS_LABELS[item.status]}
                    </span>
                  </div>
                  {item.rating && (
                    <span className="absolute right-2.5 top-2.5 chip bg-amber-400/95 text-[10px] font-semibold text-amber-950">
                      <Star className="h-3 w-3 fill-current" /> {item.rating}
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{item.title}</h3>
                  {item.creator && <p className="text-[11px] text-slate-500">{item.creator}</p>}

                  {item.review && (
                    <p className="mt-2 line-clamp-3 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                      {item.review}
                    </p>
                  )}

                  <div className="mt-2 flex flex-wrap gap-1">
                    <span className="chip bg-slate-500/10 text-[9px] text-slate-600 dark:text-slate-300">
                      {MEDIA_FORMAT_LABELS[item.format]}
                    </span>
                    {item.minutesEstimate && (
                      <span className="chip bg-slate-500/10 text-[9px] text-slate-600 dark:text-slate-300">
                        {formatMinutes(item.minutesEstimate)}
                      </span>
                    )}
                    {item.tags.slice(0, 2).map((tag) => (
                      <span
                        key={tag}
                        className="chip bg-accent-500/10 text-[9px] text-accent-700 dark:text-accent-300"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                    <select
                      value={item.status}
                      onChange={(event) => applyStatus.mutate({ id: item.id, nextStatus: event.target.value })}
                      className="input w-auto py-1 text-[10px]"
                      aria-label="Змінити статус"
                    >
                      {Object.entries(STATUS_LABELS).map(([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      ))}
                    </select>

                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="rounded-lg px-2 py-1 text-[10px] font-medium text-accent-600 transition hover:bg-accent-500/10 dark:text-accent-400"
                      >
                        Редагувати
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(item)}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-500/10"
                        aria-label="Видалити"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Редагувати елемент' : 'Новий елемент медіатеки'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setFormOpen(false)}>
              Скасувати
            </Button>
            <Button onClick={() => save.mutate()} loading={save.isPending} disabled={!form.title.trim()}>
              {editing ? 'Зберегти' : 'Додати'}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="media-type">
                Тип
              </label>
              <select
                id="media-type"
                value={form.type}
                onChange={(event) => setForm({ ...form, type: event.target.value as MediaType })}
                className="input"
              >
                {Object.entries(MEDIA_TYPE_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="media-status">
                Статус
              </label>
              <select
                id="media-status"
                value={form.status}
                onChange={(event) => setForm({ ...form, status: event.target.value })}
                className="input"
              >
                {Object.entries(STATUS_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="label" htmlFor="media-title">
              Назва *
            </label>
            <input
              id="media-title"
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              className="input"
              placeholder="Прибуття"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="media-creator">
                Автор / студія
              </label>
              <input
                id="media-creator"
                value={form.creator}
                onChange={(event) => setForm({ ...form, creator: event.target.value })}
                className="input"
                placeholder="Дені Вільнев"
              />
            </div>
            <div>
              <label className="label" htmlFor="media-rating">
                Оцінка (1–10)
              </label>
              <input
                id="media-rating"
                type="number"
                min={1}
                max={10}
                value={form.rating}
                onChange={(event) => setForm({ ...form, rating: event.target.value })}
                className="input"
                placeholder="9"
              />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="media-cover">
              Обкладинка (URL)
            </label>
            <input
              id="media-cover"
              value={form.coverUrl}
              onChange={(event) => setForm({ ...form, coverUrl: event.target.value })}
              className="input"
              placeholder="https://…"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="media-format">
                Формат відпочинку
              </label>
              <select
                id="media-format"
                value={form.format}
                onChange={(event) => setForm({ ...form, format: event.target.value })}
                className="input"
              >
                <option value="PASSIVE">Пасивний</option>
                <option value="ACTIVE">Активний</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="media-minutes">
                Тривалість, хв
              </label>
              <input
                id="media-minutes"
                type="number"
                min={0}
                step={5}
                value={form.minutesEstimate}
                onChange={(event) => setForm({ ...form, minutesEstimate: event.target.value })}
                className="input"
                placeholder="116"
              />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="media-tags">
              Теги (через кому)
            </label>
            <input
              id="media-tags"
              value={form.tags}
              onChange={(event) => setForm({ ...form, tags: event.target.value })}
              className="input"
              placeholder="фантастика, спокій"
            />
          </div>

          <div>
            <label className="label" htmlFor="media-review">
              Особистий відгук
            </label>
            <textarea
              id="media-review"
              value={form.review}
              onChange={(event) => setForm({ ...form, review: event.target.value })}
              className="input min-h-[80px] resize-y"
              placeholder="Що сподобалось, кому порадите…"
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={recommendOpen}
        onClose={() => setRecommendOpen(false)}
        title="Підбір під настрій"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setRecommendOpen(false)}>
              Скасувати
            </Button>
            <Button onClick={() => recommend.mutate()} loading={recommend.isPending}>
              <Sparkles className="h-3.5 w-3.5" /> Підібрати
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <label className="label" htmlFor="rec-mood">
              Настрій
            </label>
            <select
              id="rec-mood"
              value={mood}
              onChange={(event) => setMood(event.target.value)}
              className="input"
            >
              {MOODS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label" htmlFor="rec-tone">
              Бажаний тон
            </label>
            <select
              id="rec-tone"
              value={tone}
              onChange={(event) => setTone(event.target.value)}
              className="input"
            >
              {TONES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label" htmlFor="rec-minutes">
              Доступно часу: {availableMinutes} хв
            </label>
            <input
              id="rec-minutes"
              type="range"
              min={15}
              max={300}
              step={15}
              value={availableMinutes}
              onChange={(event) => setAvailableMinutes(Number(event.target.value))}
              className="w-full accent-accent-500"
            />
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Видалити елемент?"
        description={`«${deleting?.title ?? ''}» буде видалено з медіатеки.`}
        onConfirm={() => deleting && remove.mutate(deleting.id)}
        onCancel={() => setDeleting(null)}
        loading={remove.isPending}
      />
    </div>
  );
}