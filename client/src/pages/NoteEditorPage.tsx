import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Eye,
  FileUp,
  Layers,
  Link2,
  ListChecks,
  Loader2,
  Pencil,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { aiApi, studyApi } from '@/api/endpoints';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { SkeletonRows } from '@/components/ui/Skeleton';
import { AiDraftPanel } from '@/components/ai/AiDraftPanel';
import { AiErrorNotice } from '@/components/ai/AiErrorNotice';
import { useToast } from '@/hooks/useToast';
import { cn, formatBytes, formatDay } from '@/lib/utils';
import type { NoteDigest, NoteLinks, QuizPayload } from '@/types';

type Tab = 'edit' | 'preview';

export function NoteEditorPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { notify } = useToast();

  const [tab, setTab] = useState<Tab>('edit');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [dirty, setDirty] = useState(false);

  const [digest, setDigest] = useState<{ data: NoteDigest; source: string; warning?: string } | null>(null);
  const [quizDraft, setQuizDraft] = useState<{ data: QuizPayload; source: string; warning?: string } | null>(null);
  const [links, setLinks] = useState<{ data: NoteLinks; source: string; warning?: string } | null>(null);
  const [quizConfigOpen, setQuizConfigOpen] = useState(false);
  const [questionCount, setQuestionCount] = useState(5);
  const [difficulty, setDifficulty] = useState('MEDIUM');

  const { data: note, isLoading } = useQuery({
    queryKey: ['note', id],
    queryFn: () => studyApi.note(id),
    enabled: Boolean(id),
  });

  useEffect(() => {
    if (note) {
      setTitle(note.title);
      setContent(note.contentMd);
      setDirty(false);
    }
  }, [note]);

  const save = useMutation({
    mutationFn: () => studyApi.updateNote(id, { title, contentMd: content }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['note', id] });
      void queryClient.invalidateQueries({ queryKey: ['notes'] });
      setDirty(false);
      notify('Конспект збережено', 'success');
    },
    onError: (error: Error) => notify(error.message, 'error'),
  });

  const upload = useMutation({
    mutationFn: (file: File) => studyApi.uploadAttachment(id, file),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: ['note', id] });
      notify(
        result.hasText ? 'Файл завантажено, текст витягнуто' : 'Файл завантажено (текст не витягнуто)',
        'success',
      );
    },
    onError: (error: Error) => notify(error.message, 'error'),
  });

  const removeAttachment = useMutation({
    mutationFn: (attachmentId: string) => studyApi.removeAttachment(attachmentId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['note', id] });
      notify('Файл видалено', 'success');
    },
    onError: (error: Error) => notify(error.message, 'error'),
  });

  const generateDigest = useMutation({
    mutationFn: () => aiApi.digestNote(id),
    onSuccess: (result) => setDigest({ data: result.data, source: result.source, warning: result.warning }),
    onError: (error: Error) => notify(error.message, 'error'),
  });

  const applyDigest = useMutation({
    mutationFn: () => {
      if (!digest) throw new Error('Немає чернетки');
      return aiApi.applyDigest({ noteId: id, tldr: digest.data.tldr, keywords: digest.data.keywords });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['note', id] });
      notify('TL;DR і словник застосовано', 'success');
    },
    onError: (error: Error) => notify(error.message, 'error'),
  });

  const saveFlashcards = useMutation({
    mutationFn: () => {
      if (!digest) throw new Error('Немає чернетки');
      return aiApi.saveFlashcards({ noteId: id, cards: digest.data.flashcards });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['note', id] });
      void queryClient.invalidateQueries({ queryKey: ['flashcards'] });
      notify('Картки додано до повторення', 'success');
    },
    onError: (error: Error) => notify(error.message, 'error'),
  });

  const generateQuiz = useMutation({
    mutationFn: () => aiApi.generateQuiz({ noteId: id, questionCount, difficulty }),
    onSuccess: (result) => {
      setQuizDraft({ data: result.data, source: result.source, warning: result.warning });
      setQuizConfigOpen(false);
    },
    onError: (error: Error) => notify(error.message, 'error'),
  });

  const saveQuiz = useMutation({
    mutationFn: () => {
      if (!quizDraft) throw new Error('Немає чернетки');
      return aiApi.saveQuiz({
        noteId: id,
        title: quizDraft.data.title,
        difficulty,
        questions: quizDraft.data.questions,
      });
    },
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: ['note', id] });
      setQuizDraft(null);
      notify('Тест збережено', 'success');
      navigate(`/quiz/${result.id}`);
    },
    onError: (error: Error) => notify(error.message, 'error'),
  });

  const suggestLinks = useMutation({
    mutationFn: () => aiApi.noteLinks(id),
    onSuccess: (result) => setLinks({ data: result.data, source: result.source, warning: result.warning }),
    onError: (error: Error) => notify(error.message, 'error'),
  });

  const wordCount = useMemo(() => content.trim().split(/\s+/).filter(Boolean).length, [content]);

  if (isLoading) {
    return (
      <Card>
        <SkeletonRows rows={8} />
      </Card>
    );
  }

  if (!note) {
    return (
      <div className="rounded-card border border-dashed border-slate-200 p-10 text-center dark:border-white/10">
        <p className="text-sm text-slate-600 dark:text-slate-300">Конспект не знайдено</p>
        <Link to="/study" className="btn-secondary mt-4 text-xs">
          Повернутися до навчання
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            to="/study"
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 dark:hover:bg-white/10"
            aria-label="Назад"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <p className="truncate text-[11px] text-slate-500">
              {note.topic.subject.title} · {note.topic.title}
            </p>
            <input
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                setDirty(true);
              }}
              className="w-full min-w-0 border-none bg-transparent p-0 text-lg font-semibold text-slate-900 outline-none focus:ring-0 dark:text-white"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-slate-500">{wordCount} слів</span>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => save.mutate()}
            loading={save.isPending}
            disabled={!dirty}
          >
            <Save className="h-3.5 w-3.5" /> Зберегти
          </Button>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <Card className="p-0">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 dark:border-white/10">
              <div className="flex gap-1 rounded-lg bg-slate-100 p-0.5 dark:bg-white/5">
                {(['edit', 'preview'] as Tab[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setTab(mode)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium transition',
                      tab === mode
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-white/10 dark:text-white'
                        : 'text-slate-500 dark:text-slate-400',
                    )}
                  >
                    {mode === 'edit' ? <Pencil className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                    {mode === 'edit' ? 'Редактор' : 'Перегляд'}
                  </button>
                ))}
              </div>
              <span className="text-[10px] text-slate-400">Markdown</span>
            </div>

            {tab === 'edit' ? (
              <textarea
                value={content}
                onChange={(event) => {
                  setContent(event.target.value);
                  setDirty(true);
                }}
                className="min-h-[520px] w-full resize-y border-none bg-transparent px-4 py-3 font-mono text-[13px] leading-relaxed text-slate-800 outline-none focus:ring-0 dark:text-slate-200"
                placeholder="# Заголовок&#10;&#10;Текст конспекту в Markdown…"
              />
            ) : (
              <div className="prose-note min-h-[520px] px-5 py-4">
                {content.trim() ? (
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
                ) : (
                  <p className="text-xs text-slate-400">Конспект порожній</p>
                )}
              </div>
            )}
          </Card>

          {note.tldr && (
            <Card>
              <CardHeader title="TL;DR" subtitle="Стислий виклад" />
              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">{note.tldr}</p>
            </Card>
          )}

          {note.keywords.length > 0 && (
            <Card>
              <CardHeader title="Словник термінів" subtitle={`${note.keywords.length} понять`} />
              <dl className="space-y-2">
                {note.keywords.map((keyword) => (
                  <div key={keyword.term} className="rounded-xl bg-slate-50/80 px-3 py-2 dark:bg-white/[0.03]">
                    <dt className="text-xs font-semibold text-slate-800 dark:text-slate-100">{keyword.term}</dt>
                    <dd className="mt-0.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                      {keyword.definition}
                    </dd>
                  </div>
                ))}
              </dl>
            </Card>
          )}

          {quizDraft && (
            <AiDraftPanel
              title={`Чернетка тесту: ${quizDraft.data.title}`}
              source={quizDraft.source as 'model' | 'cache' | 'fallback'}
              warning={quizDraft.warning}
              onAccept={() => saveQuiz.mutate()}
              onReject={() => setQuizDraft(null)}
              onRegenerate={() => generateQuiz.mutate()}
              acceptLabel="Зберегти тест і пройти"
              busy={saveQuiz.isPending || generateQuiz.isPending}
            >
              <ol className="space-y-2">
                {quizDraft.data.questions.map((question, index) => (
                  <li key={index} className="rounded-xl bg-white/70 px-3 py-2 dark:bg-white/5">
                    <p className="text-xs font-medium text-slate-800 dark:text-slate-100">
                      {index + 1}. {question.prompt}
                    </p>
                    <ul className="mt-1 space-y-0.5">
                      {question.options.map((option, optionIndex) => (
                        <li
                          key={optionIndex}
                          className={cn(
                            'text-[11px]',
                            optionIndex === question.correctIndex
                              ? 'font-medium text-emerald-700 dark:text-emerald-400'
                              : 'text-slate-500 dark:text-slate-400',
                          )}
                        >
                          {optionIndex === question.correctIndex ? '✓ ' : '· '}
                          {option}
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            </AiDraftPanel>
          )}

          {digest && (
            <AiDraftPanel
              title="Багаторівневе конспектування"
              source={digest.source as 'model' | 'cache' | 'fallback'}
              warning={digest.warning}
              onAccept={() => applyDigest.mutate()}
              onReject={() => setDigest(null)}
              onRegenerate={() => generateDigest.mutate()}
              acceptLabel="Застосувати TL;DR і словник"
              busy={applyDigest.isPending}
            >
              <div>
                <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">TL;DR</p>
                <p className="rounded-lg bg-white/70 px-3 py-2 text-[11px] leading-relaxed dark:bg-white/5">
                  {digest.data.tldr}
                </p>
              </div>

              {digest.data.keywords.length > 0 && (
                <div>
                  <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Словник ({digest.data.keywords.length})
                  </p>
                  <ul className="space-y-1">
                    {digest.data.keywords.map((keyword) => (
                      <li key={keyword.term} className="rounded-lg bg-white/70 px-3 py-1.5 text-[11px] dark:bg-white/5">
                        <span className="font-medium">{keyword.term}</span> — {keyword.definition}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {digest.data.flashcards.length > 0 && (
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Картки ({digest.data.flashcards.length})
                    </p>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => saveFlashcards.mutate()}
                      loading={saveFlashcards.isPending}
                    >
                      <Layers className="h-3 w-3" /> Додати до повторення
                    </Button>
                  </div>
                  <ul className="space-y-1">
                    {digest.data.flashcards.slice(0, 6).map((card, index) => (
                      <li key={index} className="rounded-lg bg-white/70 px-3 py-1.5 text-[11px] dark:bg-white/5">
                        <p className="font-medium text-slate-800 dark:text-slate-100">{card.front}</p>
                        <p className="mt-0.5 text-slate-500 dark:text-slate-400">{card.back}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </AiDraftPanel>
          )}

          {links && (
            <AiDraftPanel
              title="Тематичні зв'язки"
              source={links.source as 'model' | 'cache' | 'fallback'}
              warning={links.warning}
              onReject={() => setLinks(null)}
              onRegenerate={() => suggestLinks.mutate()}
              busy={suggestLinks.isPending}
            >
              {links.data.links.length === 0 ? (
                <p className="text-[11px] text-slate-500">Зв'язків не знайдено.</p>
              ) : (
                <ul className="space-y-1.5">
                  {links.data.links.map((link) => (
                    <li key={link.noteId} className="rounded-lg bg-white/70 px-3 py-2 dark:bg-white/5">
                      <div className="flex items-center justify-between gap-2">
                        <Link
                          to={`/study/notes/${link.noteId}`}
                          className="text-[11px] font-medium text-accent-700 hover:underline dark:text-accent-300"
                        >
                          {link.title}
                        </Link>
                        <Badge tone="accent">{link.relation}</Badge>
                      </div>
                      <p className="mt-0.5 text-[10px] text-slate-500">{link.reason}</p>
                    </li>
                  ))}
                </ul>
              )}
            </AiDraftPanel>
          )}

          {(generateDigest.isError || generateQuiz.isError || suggestLinks.isError) && (
            <AiErrorNotice
              message={
                (generateDigest.error ?? generateQuiz.error ?? suggestLinks.error) instanceof Error
                  ? ((generateDigest.error ?? generateQuiz.error ?? suggestLinks.error) as Error).message
                  : 'ШІ-сервіс недоступний'
              }
            />
          )}
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title="ШІ-інструменти" subtitle="Результати — чернетки" />
            <div className="space-y-2">
              <Button
                variant="secondary"
                className="w-full justify-start"
                onClick={() => generateDigest.mutate()}
                loading={generateDigest.isPending}
              >
                <Sparkles className="h-4 w-4" /> TL;DR, словник, картки
              </Button>
              <Button
                variant="secondary"
                className="w-full justify-start"
                onClick={() => setQuizConfigOpen(true)}
              >
                <ListChecks className="h-4 w-4" /> Згенерувати тест
              </Button>
              <Button
                variant="secondary"
                className="w-full justify-start"
                onClick={() => suggestLinks.mutate()}
                loading={suggestLinks.isPending}
              >
                <Link2 className="h-4 w-4" /> Знайти зв'язки
              </Button>
            </div>
          </Card>

          <Card>
            <CardHeader title="Файли" subtitle="txt, md, pdf — до 10 МБ" />
            <label className="flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border border-dashed border-slate-200 px-3 py-5 text-center transition hover:border-accent-300 hover:bg-accent-500/5 dark:border-white/10">
              {upload.isPending ? (
                <Loader2 className="h-5 w-5 animate-spin text-accent-500" />
              ) : (
                <FileUp className="h-5 w-5 text-slate-400" />
              )}
              <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                {upload.isPending ? 'Завантаження…' : 'Обрати файл'}
              </span>
              <span className="text-[10px] text-slate-400">Текст витягується для ШІ-контексту</span>
              <input
                type="file"
                accept=".txt,.md,.pdf,text/plain,text/markdown,application/pdf"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) upload.mutate(file);
                  event.target.value = '';
                }}
              />
            </label>

            {note.attachments.length > 0 && (
              <ul className="mt-3 space-y-1.5">
                {note.attachments.map((attachment) => (
                  <li
                    key={attachment.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-slate-50/80 px-2.5 py-1.5 dark:bg-white/[0.03]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-medium text-slate-700 dark:text-slate-200">
                        {attachment.filename}
                      </p>
                      <p className="text-[10px] text-slate-400">{formatBytes(attachment.size)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeAttachment.mutate(attachment.id)}
                      className="rounded p-1 text-slate-400 transition hover:text-rose-500"
                      aria-label="Видалити файл"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader title="Тести" subtitle={`${note.quizzes.length} збережено`} />
            {note.quizzes.length === 0 ? (
              <p className="text-[11px] text-slate-500">Ще немає тестів для цього конспекту.</p>
            ) : (
              <ul className="space-y-1.5">
                {note.quizzes.map((quiz) => (
                  <li
                    key={quiz.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-slate-50/80 px-2.5 py-2 dark:bg-white/[0.03]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-medium text-slate-700 dark:text-slate-200">
                        {quiz.title}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {quiz._count.questions} питань · {formatDay(quiz.createdAt, 'd MMM')}
                      </p>
                    </div>
                    <Link to={`/quiz/${quiz.id}`} className="btn-secondary px-2 py-1 text-[10px]">
                      Пройти
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader title="Картки" subtitle={`${note.flashcards.length} у повторенні`} />
            {note.flashcards.length === 0 ? (
              <p className="text-[11px] text-slate-500">Карток ще немає.</p>
            ) : (
              <ul className="space-y-1.5">
                {note.flashcards.slice(0, 5).map((card) => (
                  <li key={card.id} className="rounded-lg bg-slate-50/80 px-2.5 py-1.5 dark:bg-white/[0.03]">
                    <p className="text-[11px] font-medium text-slate-700 dark:text-slate-200">{card.front}</p>
                    <p className="mt-0.5 text-[10px] text-slate-500">
                      наступне повторення: {formatDay(card.dueDate, 'd MMM')}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            <Link to="/flashcards" className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-accent-600 dark:text-accent-400">
              <BookOpen className="h-3 w-3" /> Перейти до повторення
            </Link>
          </Card>
        </div>
      </div>

      <Modal
        open={quizConfigOpen}
        onClose={() => setQuizConfigOpen(false)}
        title="Параметри тесту"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setQuizConfigOpen(false)}>
              Скасувати
            </Button>
            <Button onClick={() => generateQuiz.mutate()} loading={generateQuiz.isPending}>
              <Sparkles className="h-3.5 w-3.5" /> Згенерувати
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <label className="label" htmlFor="quiz-count">
              Кількість питань: {questionCount}
            </label>
            <input
              id="quiz-count"
              type="range"
              min={3}
              max={15}
              value={questionCount}
              onChange={(event) => setQuestionCount(Number(event.target.value))}
              className="w-full accent-accent-500"
            />
          </div>
          <div>
            <label className="label" htmlFor="quiz-difficulty">
              Складність
            </label>
            <select
              id="quiz-difficulty"
              value={difficulty}
              onChange={(event) => setDifficulty(event.target.value)}
              className="input"
            >
              <option value="EASY">Легка</option>
              <option value="MEDIUM">Середня</option>
              <option value="HARD">Складна</option>
            </select>
          </div>
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-slate-500 dark:bg-white/5">
            <Check className="mr-1 inline h-3 w-3" />
            Тест буде збережено лише після вашого підтвердження.
          </p>
        </div>
      </Modal>
    </div>
  );
}