import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { quizApi } from '@/api/endpoints';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { SkeletonRows } from '@/components/ui/Skeleton';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { useToast } from '@/hooks/useToast';
import { cn } from '@/lib/utils';
import type { QuizResult } from '@/types';

export function QuizPage() {
  const { id = '' } = useParams();
  const { notify } = useToast();

  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [result, setResult] = useState<QuizResult | null>(null);

  const { data: quiz, isLoading } = useQuery({
    queryKey: ['quiz', id],
    queryFn: () => quizApi.get(id),
    enabled: Boolean(id),
  });

  const submit = useMutation({
    mutationFn: () => {
      if (!quiz) throw new Error('Тест не завантажено');
      return quizApi.submit(
        id,
        quiz.questions.map((_, index) => answers[index] ?? -1),
      );
    },
    onSuccess: (data) => {
      setResult(data);
      notify(`Результат: ${data.score}/${data.total}`, data.percent >= 70 ? 'success' : 'info');
    },
    onError: (error: Error) => notify(error.message, 'error'),
  });

  if (isLoading) {
    return (
      <Card>
        <SkeletonRows rows={6} />
      </Card>
    );
  }

  if (!quiz) {
    return (
      <div className="rounded-card border border-dashed border-slate-200 p-10 text-center dark:border-white/10">
        <p className="text-sm text-slate-600 dark:text-slate-300">Тест не знайдено</p>
        <Link to="/study" className="btn-secondary mt-4 text-xs">
          До навчання
        </Link>
      </div>
    );
  }

  const answeredCount = Object.keys(answers).length;

  return (
    <div className="mx-auto max-w-3xl space-y-4 animate-fade-in">
      <div className="flex items-center gap-2">
        <Link
          to={`/study/notes/${quiz.noteId}`}
          className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 dark:hover:bg-white/10"
          aria-label="Назад до конспекту"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-lg font-semibold text-slate-900 dark:text-white">{quiz.title}</h1>
          <p className="text-[11px] text-slate-500">
            {quiz.questions.length} питань · складність {quiz.difficulty.toLowerCase()}
          </p>
        </div>
      </div>

      {result ? (
        <Card>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-slate-500">Результат</p>
              <p className="text-3xl font-semibold text-slate-900 dark:text-white">
                {result.score}/{result.total}
              </p>
            </div>
            <Badge tone={result.percent >= 70 ? 'success' : result.percent >= 40 ? 'warning' : 'danger'}>
              {result.percent}%
            </Badge>
          </div>

          <ProgressBar
            value={result.percent}
            tone={result.percent >= 70 ? 'success' : result.percent >= 40 ? 'warning' : 'danger'}
            className="mb-5 h-2"
          />

          <div className="space-y-3">
            {result.results.map((item, index) => (
              <div
                key={item.questionId}
                className={cn(
                  'rounded-xl border px-3.5 py-3',
                  item.isCorrect
                    ? 'border-emerald-500/30 bg-emerald-500/5'
                    : 'border-rose-500/30 bg-rose-500/5',
                )}
              >
                <div className="flex items-start gap-2">
                  {item.isCorrect ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-slate-800 dark:text-slate-100">
                      {index + 1}. {item.prompt}
                    </p>

                    {!item.isCorrect && (
                      <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400">
                        Ваша відповідь: {quiz.questions[index]?.options[item.given] ?? '—'}
                        <br />
                        Правильно: {quiz.questions[index]?.options[item.correctIndex] ?? '—'}
                      </p>
                    )}

                    {item.explanation && (
                      <p className="mt-1.5 rounded-lg bg-white/70 px-2.5 py-1.5 text-[11px] leading-relaxed text-slate-600 dark:bg-white/5 dark:text-slate-300">
                        {item.explanation}
                      </p>
                    )}

                    {item.sourceSnippet && (
                      <p className="mt-1.5 border-l-2 border-accent-400 pl-2.5 text-[10px] italic leading-relaxed text-slate-500 dark:text-slate-400">
                        «{item.sourceSnippet}»
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                setResult(null);
                setAnswers({});
              }}
            >
              <RotateCcw className="h-4 w-4" /> Пройти ще раз
            </Button>
            <Link to={`/study/notes/${quiz.noteId}`} className="btn-primary">
              Повторити конспект
            </Link>
          </div>
        </Card>
      ) : (
        <>
          <Card className="p-4">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>
                Відповіли на {answeredCount} з {quiz.questions.length}
              </span>
              <span>{Math.round((answeredCount / quiz.questions.length) * 100)}%</span>
            </div>
            <ProgressBar value={(answeredCount / quiz.questions.length) * 100} className="mt-2" />
          </Card>

          {quiz.questions.map((question, index) => (
            <Card key={question.id}>
              <CardHeader title={`${index + 1}. ${question.prompt}`} />
              <div className="space-y-1.5">
                {question.options.map((option, optionIndex) => (
                  <button
                    key={optionIndex}
                    type="button"
                    onClick={() => setAnswers((current) => ({ ...current, [index]: optionIndex }))}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-xs transition',
                      answers[index] === optionIndex
                        ? 'border-accent-400 bg-accent-500/10 text-accent-800 dark:text-accent-200'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5',
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-medium',
                        answers[index] === optionIndex
                          ? 'border-accent-500 bg-accent-500 text-white'
                          : 'border-slate-300 text-slate-500 dark:border-white/20',
                      )}
                    >
                      {String.fromCharCode(65 + optionIndex)}
                    </span>
                    {option}
                  </button>
                ))}
              </div>
            </Card>
          ))}

          <div className="flex justify-end">
            <Button
              onClick={() => submit.mutate()}
              loading={submit.isPending}
              disabled={answeredCount < quiz.questions.length}
            >
              Завершити тест
            </Button>
          </div>
        </>
      )}
    </div>
  );
}