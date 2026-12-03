import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, ChevronRight, FileText, Plus, Search, Sparkles, Trash2 } from 'lucide-react';
import { aiApi, studyApi } from '@/api/endpoints';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { SkeletonRows } from '@/components/ui/Skeleton';
import { useToast } from '@/hooks/useToast';
import { formatDay } from '@/lib/utils';
import type { SemanticHit } from '@/types';

export function StudyPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { notify } = useToast();

  const [subjectModal, setSubjectModal] = useState(false);
  const [subjectTitle, setSubjectTitle] = useState('');
  const [subjectDescription, setSubjectDescription] = useState('');
  const [subjectColor, setSubjectColor] = useState('#7C5CFC');

  const [topicModal, setTopicModal] = useState<string | null>(null);
  const [topicTitle, setTopicTitle] = useState('');

  const [noteModal, setNoteModal] = useState<string | null>(null);
  const [noteTitle, setNoteTitle] = useState('');

  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<SemanticHit[] | null>(null);

  const { data: subjects = [], isLoading } = useQuery({
    queryKey: ['subjects'],
    queryFn: studyApi.subjects,
  });

  const { data: notes = [] } = useQuery({
    queryKey: ['notes'],
    queryFn: () => studyApi.notes(),
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['subjects'] });
    void queryClient.invalidateQueries({ queryKey: ['notes'] });
  };

  const createSubject = useMutation({
    mutationFn: () =>
      studyApi.createSubject({
        title: subjectTitle,
        description: subjectDescription || null,
        color: subjectColor,
      }),
    onSuccess: () => {
      invalidate();
      setSubjectModal(false);
      setSubjectTitle('');
      setSubjectDescription('');
      notify('Дисципліну створено', 'success');
    },
    onError: (error: Error) => notify(error.message, 'error'),
  });

  const createTopic = useMutation({
    mutationFn: () => studyApi.createTopic({ subjectId: topicModal as string, title: topicTitle }),
    onSuccess: () => {
      invalidate();
      setTopicModal(null);
      setTopicTitle('');
      notify('Тему додано', 'success');
    },
    onError: (error: Error) => notify(error.message, 'error'),
  });

  const createNote = useMutation({
    mutationFn: () => studyApi.createNote({ topicId: noteModal as string, title: noteTitle, contentMd: '' }),
    onSuccess: (note) => {
      invalidate();
      setNoteModal(null);
      setNoteTitle('');
      notify('Конспект створено', 'success');
      navigate(`/study/notes/${note.id}`);
    },
    onError: (error: Error) => notify(error.message, 'error'),
  });

  const removeSubject = useMutation({
    mutationFn: (id: string) => studyApi.removeSubject(id),
    onSuccess: () => {
      invalidate();
      notify('Дисципліну видалено', 'success');
    },
    onError: (error: Error) => notify(error.message, 'error'),
  });

  const search = useMutation({
    mutationFn: () => aiApi.semanticSearch(query),
    onSuccess: (result) => setHits(result.hits),
    onError: (error: Error) => notify(error.message, 'error'),
  });

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Навчання</h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Дисципліна → тема → конспект. Семантичний пошук за змістом.
          </p>
        </div>
        <Button onClick={() => setSubjectModal(true)}>
          <Plus className="h-4 w-4" /> Нова дисципліна
        </Button>
      </div>

      <Card>
        <CardHeader title="Семантичний пошук" subtitle="Шукає за змістом, а не лише за назвою" />
        <div className="flex flex-wrap gap-2">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && query.trim().length >= 2) search.mutate();
              }}
              placeholder="Наприклад: транзитивна залежність"
              className="input pl-9"
            />
          </div>
          <Button
            variant="secondary"
            onClick={() => search.mutate()}
            loading={search.isPending}
            disabled={query.trim().length < 2}
          >
            <Sparkles className="h-4 w-4" /> Знайти
          </Button>
        </div>

        {hits && (
          <div className="mt-3 space-y-2">
            {hits.length === 0 ? (
              <p className="text-xs text-slate-500">Нічого не знайдено. Спробуйте інший запит.</p>
            ) : (
              hits.map((hit) => (
                <Link
                  key={hit.noteId}
                  to={`/study/notes/${hit.noteId}`}
                  className="block rounded-xl border border-slate-200/70 px-3 py-2.5 transition hover:border-accent-300 hover:bg-accent-500/5 dark:border-white/10"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-slate-800 dark:text-slate-100">{hit.title}</p>
                    <Badge tone="accent">{(hit.score * 100).toFixed(0)}%</Badge>
                  </div>
                  <p className="mt-0.5 text-[10px] text-slate-500">{hit.subject}</p>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                    {hit.snippet}
                  </p>
                </Link>
              ))
            )}
          </div>
        )}
      </Card>

      {isLoading ? (
        <Card>
          <SkeletonRows rows={4} />
        </Card>
      ) : subjects.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Ще немає дисциплін"
          description="Створіть дисципліну, додайте теми й конспекти. Потім згенеруйте тести та картки."
          action={
            <Button onClick={() => setSubjectModal(true)}>
              <Plus className="h-4 w-4" /> Створити дисципліну
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {subjects.map((subject) => (
            <Card key={subject.id} className="card-hover">
              <div className="mb-3 flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <span
                    className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white"
                    style={{ background: subject.color }}
                  >
                    <BookOpen className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{subject.title}</h2>
                    {subject.description && (
                      <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                        {subject.description}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeSubject.mutate(subject.id)}
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-500/10"
                  aria-label="Видалити дисципліну"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="space-y-1.5">
                {subject.topics.length === 0 && (
                  <p className="rounded-xl bg-slate-50 px-3 py-2 text-[11px] text-slate-500 dark:bg-white/5">
                    Ще немає тем. Додайте першу тему, щоб створити конспект.
                  </p>
                )}

                {subject.topics.map((topic) => (
                  <div
                    key={topic.id}
                    className="flex items-center justify-between rounded-xl bg-slate-50/80 px-3 py-2 dark:bg-white/[0.03]"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span className="truncate text-xs text-slate-700 dark:text-slate-200">{topic.title}</span>
                      <span className="chip bg-slate-500/10 text-[9px] text-slate-500">{topic.noteCount}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNoteModal(topic.id)}
                      className="shrink-0 text-[10px] font-medium text-accent-600 hover:underline dark:text-accent-400"
                    >
                      + конспект
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setTopicModal(subject.id)}
                className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-accent-600 hover:text-accent-700 dark:text-accent-400"
              >
                <Plus className="h-3 w-3" /> Додати тему
              </button>
            </Card>
          ))}
        </div>
      )}

      <Card>
        <CardHeader
          title="Усі конспекти"
          subtitle={`${notes.length} конспектів`}
          action={
            <Link to="/flashcards" className="text-xs font-medium text-accent-600 hover:underline dark:text-accent-400">
              Картки
            </Link>
          }
        />
        {notes.length === 0 ? (
          <p className="text-xs text-slate-500">Конспектів ще немає.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-white/5">
            {notes.map((note) => (
              <Link
                key={note.id}
                to={`/study/notes/${note.id}`}
                className="flex items-center gap-3 py-2.5 transition hover:bg-slate-50/70 dark:hover:bg-white/[0.03]"
              >
                <span
                  className="h-8 w-1 shrink-0 rounded-full"
                  style={{ background: note.topic.subject.color }}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-slate-800 dark:text-slate-100">{note.title}</p>
                  <p className="text-[10px] text-slate-500">
                    {note.topic.subject.title} · {note.topic.title} · оновлено {formatDay(note.updatedAt, 'd MMM')}
                  </p>
                </div>
                <div className="hidden shrink-0 gap-1 sm:flex">
                  {note._count.quizzes > 0 && <Badge tone="accent">{note._count.quizzes} тестів</Badge>}
                  {note._count.flashcards > 0 && <Badge tone="info">{note._count.flashcards} карток</Badge>}
                  {note._count.attachments > 0 && <Badge tone="neutral">{note._count.attachments} файлів</Badge>}
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" />
              </Link>
            ))}
          </div>
        )}
      </Card>

      <Modal
        open={subjectModal}
        onClose={() => setSubjectModal(false)}
        title="Нова дисципліна"
        footer={
          <>
            <Button variant="secondary" onClick={() => setSubjectModal(false)}>
              Скасувати
            </Button>
            <Button
              onClick={() => createSubject.mutate()}
              loading={createSubject.isPending}
              disabled={!subjectTitle.trim()}
            >
              Створити
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <label className="label" htmlFor="subject-title">
              Назва *
            </label>
            <input
              id="subject-title"
              value={subjectTitle}
              onChange={(event) => setSubjectTitle(event.target.value)}
              className="input"
              placeholder="Бази даних"
              autoFocus
            />
          </div>
          <div>
            <label className="label" htmlFor="subject-description">
              Опис
            </label>
            <textarea
              id="subject-description"
              value={subjectDescription}
              onChange={(event) => setSubjectDescription(event.target.value)}
              className="input min-h-[70px] resize-y"
              placeholder="Про що ця дисципліна?"
            />
          </div>
          <div>
            <label className="label" htmlFor="subject-color">
              Колір
            </label>
            <input
              id="subject-color"
              type="color"
              value={subjectColor}
              onChange={(event) => setSubjectColor(event.target.value)}
              className="h-10 w-20 cursor-pointer rounded-lg border border-slate-200 bg-white p-1 dark:border-white/10 dark:bg-white/5"
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(topicModal)}
        onClose={() => setTopicModal(null)}
        title="Нова тема"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setTopicModal(null)}>
              Скасувати
            </Button>
            <Button
              onClick={() => createTopic.mutate()}
              loading={createTopic.isPending}
              disabled={!topicTitle.trim()}
            >
              Додати
            </Button>
          </>
        }
      >
        <label className="label" htmlFor="topic-title">
          Назва теми *
        </label>
        <input
          id="topic-title"
          value={topicTitle}
          onChange={(event) => setTopicTitle(event.target.value)}
          className="input"
          placeholder="Нормалізація"
          autoFocus
        />
      </Modal>

      <Modal
        open={Boolean(noteModal)}
        onClose={() => setNoteModal(null)}
        title="Новий конспект"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setNoteModal(null)}>
              Скасувати
            </Button>
            <Button
              onClick={() => createNote.mutate()}
              loading={createNote.isPending}
              disabled={!noteTitle.trim()}
            >
              Створити
            </Button>
          </>
        }
      >
        <label className="label" htmlFor="note-title">
          Назва конспекту *
        </label>
        <input
          id="note-title"
          value={noteTitle}
          onChange={(event) => setNoteTitle(event.target.value)}
          className="input"
          placeholder="Нормальні форми: 1НФ, 2НФ, 3НФ"
          autoFocus
        />
      </Modal>
    </div>
  );
}