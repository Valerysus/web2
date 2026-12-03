import { prisma } from '../lib/prisma.js';
import { HttpError } from '../lib/http-error.js';
import { parseJson, stringifyJson } from '../lib/json.js';
import { assertNote } from './study.service.js';

export async function getQuiz(userId: string, quizId: string) {
  const quiz = await prisma.quiz.findFirst({
    where: { id: quizId, note: { topic: { subject: { userId } } } },
    include: { questions: { orderBy: { order: 'asc' } } },
  });
  if (!quiz) throw HttpError.notFound('Тест не знайдено');

  return {
    id: quiz.id,
    noteId: quiz.noteId,
    title: quiz.title,
    difficulty: quiz.difficulty,
    createdAt: quiz.createdAt.toISOString(),
    questions: quiz.questions.map((question) => ({
      id: question.id,
      prompt: question.prompt,
      options: parseJson<string[]>(question.options, []),
      correctIndex: question.correctIndex,
      explanation: question.explanation,
      sourceSnippet: question.sourceSnippet,
    })),
  };
}

export async function saveQuiz(
  noteId: string,
  payload: {
    title: string;
    difficulty: string;
    cacheKey: string | null;
    questions: {
      prompt: string;
      options: string[];
      correctIndex: number;
      explanation: string;
      sourceSnippet: string;
    }[];
  },
) {
  return prisma.quiz.create({
    data: {
      noteId,
      title: payload.title,
      difficulty: payload.difficulty,
      cacheKey: payload.cacheKey,
      questions: {
        create: payload.questions.map((question, index) => ({
          prompt: question.prompt,
          options: stringifyJson(question.options),
          correctIndex: question.correctIndex,
          explanation: question.explanation,
          sourceSnippet: question.sourceSnippet,
          order: index,
        })),
      },
    },
    include: { questions: { orderBy: { order: 'asc' } } },
  });
}

export async function submitAttempt(
  userId: string,
  quizId: string,
  answers: number[],
) {
  const quiz = await prisma.quiz.findFirst({
    where: { id: quizId, note: { topic: { subject: { userId } } } },
    include: { questions: { orderBy: { order: 'asc' } } },
  });
  if (!quiz) throw HttpError.notFound('Тест не знайдено');

  const results = quiz.questions.map((question, index) => {
    const given = answers[index] ?? -1;
    return {
      questionId: question.id,
      prompt: question.prompt,
      given,
      correctIndex: question.correctIndex,
      isCorrect: given === question.correctIndex,
      explanation: question.explanation,
      sourceSnippet: question.sourceSnippet,
    };
  });

  const score = results.filter((result) => result.isCorrect).length;

  const attempt = await prisma.quizAttempt.create({
    data: {
      quizId,
      userId,
      answers: stringifyJson(answers),
      score,
      total: quiz.questions.length,
    },
  });

  return {
    attemptId: attempt.id,
    score,
    total: quiz.questions.length,
    percent: quiz.questions.length ? Math.round((score / quiz.questions.length) * 100) : 0,
    results,
  };
}

export async function listAttempts(userId: string, limit = 20) {
  const attempts = await prisma.quizAttempt.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: limit,
    include: { quiz: { select: { id: true, title: true } } },
  });

  return attempts.map((attempt) => ({
    id: attempt.id,
    quizId: attempt.quizId,
    quizTitle: attempt.quiz.title,
    score: attempt.score,
    total: attempt.total,
    percent: attempt.total ? Math.round((attempt.score / attempt.total) * 100) : 0,
    createdAt: attempt.createdAt.toISOString(),
  }));
}

export async function deleteQuiz(userId: string, quizId: string): Promise<void> {
  const quiz = await prisma.quiz.findFirst({
    where: { id: quizId, note: { topic: { subject: { userId } } } },
  });
  if (!quiz) throw HttpError.notFound('Тест не знайдено');
  await prisma.quiz.delete({ where: { id: quizId } });
}