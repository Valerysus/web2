import { prisma } from '../lib/prisma.js';
import { HttpError } from '../lib/http-error.js';
import { addDays, parseDay, startOfWeekUtc, toDayString, todayUtc } from '../lib/date.js';
import { parseJson } from '../lib/json.js';
import { runStructured } from '../ai/guard.js';
import { getAiProvider } from '../ai/provider.js';
import { cosineSimilarity, localEmbedding } from '../ai/local.provider.js';
import { stemTokens, tokenize } from '../ai/text.js';
import { normalizeScores, rankByBm25 } from './search.js';
import {
  diarySynthesisSchema,
  mediaRecommendationSchema,
  noteDigestSchema,
  noteLinksSchema,
  overloadAnalysisSchema,
  quizSchema,
  taskBreakdownSchema,
  type DiarySynthesis,
  type MediaRecommendation,
  type NoteDigest,
  type NoteLinks,
  type OverloadAnalysis,
  type QuizPayload,
  type TaskBreakdown,
} from '../ai/schemas.js';
import {
  diarySynthesisPrompt,
  mediaRecommendPrompt,
  noteDigestPrompt,
  noteLinksPrompt,
  overloadPrompt,
  quizPrompt,
  systemPrompts,
  taskBreakdownPrompt,
} from '../ai/prompts.js';
import { analyzeWeekLoad, DEFAULT_DAILY_CAPACITY, type LoadTask } from './overload.js';
import { assertNote } from './study.service.js';
import { toMediaDto } from './media.service.js';

export interface AiEnvelope<T> {
  data: T;
  source: 'model' | 'cache' | 'fallback';
  warning?: string;
}

// ─────────────────────────── Планування ───────────────────────────

export async function breakdownTask(
  userId: string,
  input: { taskId?: string; title?: string; description?: string | null },
): Promise<AiEnvelope<TaskBreakdown>> {
  let title = input.title?.trim() ?? '';
  let description = input.description ?? null;
  let dueDate: string | null = null;

  if (input.taskId) {
    const task = await prisma.task.findFirst({ where: { id: input.taskId, userId } });
    if (!task) throw HttpError.notFound('Задачу не знайдено');
    title = task.title;
    description = task.description;
    dueDate = task.dueDate ? toDayString(task.dueDate) : null;
  }

  if (!title) throw HttpError.badRequest('Вкажіть назву задачі');

  const history = await prisma.task.findMany({
    where: { userId, status: 'DONE', actualMinutes: { not: null } },
    orderBy: { completedAt: 'desc' },
    take: 12,
    select: { title: true, estimateMinutes: true, actualMinutes: true },
  });

  const result = await runStructured({
    kind: 'TASK_BREAKDOWN',
    schema: taskBreakdownSchema,
    system: systemPrompts.planner,
    user: taskBreakdownPrompt({ title, description, dueDate, history }),
    fallback: () => heuristicBreakdown(title, description, history),
    temperature: 0.3,
  });

  return { data: result.data, source: result.source, warning: result.warning };
}

function heuristicBreakdown(
  title: string,
  description: string | null,
  history: { estimateMinutes: number | null; actualMinutes: number | null }[],
): TaskBreakdown {
  const ratios = history
    .filter((item) => item.estimateMinutes && item.actualMinutes)
    .map((item) => (item.actualMinutes as number) / (item.estimateMinutes as number));
  const calibration = ratios.length
    ? ratios.reduce((sum, ratio) => sum + ratio, 0) / ratios.length
    : 1.15;

  const words = tokenize(`${title} ${description ?? ''}`).length;
  const base = Math.min(480, Math.max(30, words * 6 + 45));
  const estimateMinutes = Math.round((base * calibration) / 5) * 5;

  const stepCount = estimateMinutes > 180 ? 4 : estimateMinutes > 90 ? 3 : 2;
  const perStep = Math.max(10, Math.round(estimateMinutes / stepCount / 5) * 5);

  const templates = [
    'Зібрати матеріали та уточнити вимоги',
    'Зробити чорновий варіант',
    'Опрацювати деталі й перевірити',
    'Оформити результат і здати',
  ];

  return {
    estimateMinutes,
    complexity: estimateMinutes > 180 ? 'HIGH' : estimateMinutes > 60 ? 'MEDIUM' : 'LOW',
    steps: templates.slice(0, stepCount).map((step, index) => ({
      title: `${step}: ${title.slice(0, 60)}`,
      minutes: perStep,
      rationale:
        index === 0
          ? 'Старт завжди довший: потрібно зорієнтуватися в матеріалі.'
          : 'Оцінка відкалібрована за вашою історією виконаних задач.',
    })),
    risks: [
      'Оцінка без ШІ базується на середньому часі ваших задач — уточніть після першої сесії.',
    ],
  };
}

export async function analyzeOverload(
  userId: string,
  weekStartInput?: string,
): Promise<AiEnvelope<OverloadAnalysis>> {
  const weekStart = weekStartInput ? parseDay(weekStartInput) : startOfWeekUtc(todayUtc());
  const weekEnd = addDays(weekStart, 7);

  const tasks = await prisma.task.findMany({
    where: {
      userId,
      status: { not: 'DONE' },
      OR: [
        { scheduledDate: { gte: weekStart, lt: weekEnd } },
        { dueDate: { gte: weekStart, lt: weekEnd } },
      ],
    },
  });

  const loadTasks: LoadTask[] = tasks.map((task) => ({
    id: task.id,
    title: task.title,
    priority: task.priority as LoadTask['priority'],
    dueDate: task.dueDate,
    scheduledDate: task.scheduledDate,
    estimateMinutes: task.estimateMinutes,
    status: task.status,
  }));

  const local = analyzeWeekLoad(loadTasks, weekStart, DEFAULT_DAILY_CAPACITY);

  const result = await runStructured({
    kind: 'OVERLOAD',
    schema: overloadAnalysisSchema,
    system: systemPrompts.planner,
    user: overloadPrompt({
      weekStart: toDayString(weekStart),
      capacityMinutesPerDay: DEFAULT_DAILY_CAPACITY,
      tasks: tasks.map((task) => ({
        id: task.id,
        title: task.title,
        priority: task.priority,
        dueDate: task.dueDate ? toDayString(task.dueDate) : null,
        scheduledDate: task.scheduledDate ? toDayString(task.scheduledDate) : null,
        estimateMinutes: task.estimateMinutes,
      })),
    }),
    fallback: () => ({
      overloaded: local.overloaded,
      loadPercent: local.loadPercent,
      conflicts: local.conflicts,
      suggestions: local.suggestions,
      summary: local.summary,
    }),
    temperature: 0.2,
  });

  return { data: result.data, source: result.source, warning: result.warning };
}

// ─────────────────────────── Щоденник ───────────────────────────

export async function synthesizeDiary(
  userId: string,
  input: { question: string; days?: number },
): Promise<AiEnvelope<DiarySynthesis>> {
  const days = Math.min(90, Math.max(3, input.days ?? 14));
  const from = addDays(todayUtc(), -days);

  const [entries, completedTasks] = await Promise.all([
    prisma.diaryEntry.findMany({
      where: { userId, date: { gte: from } },
      orderBy: { date: 'desc' },
      take: 60,
    }),
    prisma.task.count({ where: { userId, status: 'DONE', completedAt: { gte: from } } }),
  ]);

  if (!entries.length) {
    throw HttpError.badRequest('Немає записів щоденника за цей період — спершу додайте кілька');
  }

  const streak = computeStreak(entries.map((entry) => toDayString(entry.date)));

  const result = await runStructured({
    kind: 'DIARY_SYNTHESIS',
    schema: diarySynthesisSchema,
    system: systemPrompts.coach,
    user: diarySynthesisPrompt({
      question: input.question,
      entries: entries.map((entry) => ({
        date: toDayString(entry.date),
        content: entry.content,
        mood: entry.mood,
        energy: entry.energy,
        tags: parseJson<string[]>(entry.tags, []),
      })),
      completedTasks,
      streakDays: streak,
    }),
    fallback: () => heuristicDiarySynthesis(entries, completedTasks, streak),
    temperature: 0.5,
  });

  return { data: result.data, source: result.source, warning: result.warning };
}

function heuristicDiarySynthesis(
  entries: { date: Date; content: string; mood: number | null; energy: number | null; tags: string }[],
  completedTasks: number,
  streak: number,
): DiarySynthesis {
  const moods = entries.map((entry) => entry.mood).filter((value): value is number => value !== null);
  const energies = entries
    .map((entry) => entry.energy)
    .filter((value): value is number => value !== null);

  const avgMood = moods.length ? moods.reduce((a, b) => a + b, 0) / moods.length : null;
  const avgEnergy = energies.length ? energies.reduce((a, b) => a + b, 0) / energies.length : null;

  const tagCounts = new Map<string, number>();
  for (const entry of entries) {
    for (const tag of parseJson<string[]>(entry.tags, [])) {
      tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
    }
  }
  const topTags = [...tagCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);

  const lowEnergyDays = entries.filter((entry) => (entry.energy ?? 5) <= 2).length;

  return {
    summary: `За ${entries.length} записів середній настрій ${avgMood ? avgMood.toFixed(1) : '—'}/5, енергія ${avgEnergy ? avgEnergy.toFixed(1) : '—'}/5. Завершено ${completedTasks} задач, стрік щоденника — ${streak} дн.`,
    patterns: [
      topTags.length
        ? `Найчастіші теги: ${topTags.map(([tag, count]) => `${tag} (${count})`).join(', ')}.`
        : 'Теги настрою ще не заповнені — додайте 2–3, щоб побачити патерни.',
      avgEnergy !== null && avgEnergy < 3
        ? 'Середня енергія нижча за норму — варто перевірити режим сну.'
        : 'Рівень енергії стабільний протягом періоду.',
    ],
    fatigueFactors: lowEnergyDays
      ? [`${lowEnergyDays} дн. з низькою енергією — ймовірно, після насичених навчальних блоків.`]
      : ['Явних чинників виснаження не виявлено.'],
    habitProgress: [
      `Стрік ведення щоденника: ${streak} дн.`,
      `Завершених задач за період: ${completedTasks}.`,
    ],
    recommendations: [
      'Плануйте найскладніші задачі на пік енергії (зазвичай перша половина дня).',
      'Після 90 хвилин фокус-роботи робіть 10-хвилинну перерву без екрана.',
    ],
  };
}

function computeStreak(dayStrings: string[]): number {
  const set = new Set(dayStrings);
  let streak = 0;
  const today = todayUtc();

  for (let i = 0; i < 400; i += 1) {
    const key = toDayString(addDays(today, -i));
    if (set.has(key)) streak += 1;
    else if (i === 0) continue;
    else break;
  }

  return streak;
}

// ─────────────────────────── Навчання ───────────────────────────

export async function generateQuiz(
  userId: string,
  input: { noteId: string; questionCount: number; difficulty: string },
): Promise<AiEnvelope<QuizPayload> & { noteId: string }> {
  const note = await assertNote(userId, input.noteId);
  const content = await noteContentWithAttachments(note.id, note.contentMd);

  if (content.trim().length < 120) {
    throw HttpError.badRequest('Конспект закороткий для генерації тесту (мінімум ~120 символів)');
  }

  const result = await runStructured({
    kind: 'QUIZ',
    schema: quizSchema,
    system: systemPrompts.tutor,
    user: quizPrompt({
      noteTitle: note.title,
      content,
      questionCount: input.questionCount,
      difficulty: input.difficulty,
    }),
    fallback: () => heuristicQuiz(note.title, content, input.questionCount),
    cacheable: true,
    temperature: 0.4,
  });

  return { data: result.data, source: result.source, warning: result.warning, noteId: note.id };
}

function heuristicQuiz(title: string, content: string, count: number): QuizPayload {
  const plain = content.replace(/[#*`>_]/g, ' ').replace(/\s+/g, ' ').trim();
  const sentences = plain
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 50 && sentence.length < 400);

  const pool = sentences.length ? sentences : [plain.slice(0, 300)];

  // Ключові терміни конспекту — джерело і правильних відповідей, і дистракторів.
  const frequencies = new Map<string, number>();
  for (const token of tokenize(plain)) {
    frequencies.set(token, (frequencies.get(token) ?? 0) + 1);
  }
  const terms = [...frequencies.entries()]
    .filter(([term]) => term.length >= 5)
    .sort((a, b) => b[1] - a[1])
    .map(([term]) => term);

  if (terms.length < 4) {
    return {
      title: `Тест: ${title}`,
      questions: pool.slice(0, count).map((sentence, index) => ({
        prompt: `Яке твердження відповідає конспекту (фрагмент ${index + 1})?`,
        options: [
          sentence.slice(0, 120),
          'Твердження, якого немає в конспекті',
          'Протилежне до викладеного в конспекті',
          'Узагальнення, не підкріплене конспектом',
        ],
        correctIndex: 0,
        explanation: 'Правильний варіант дослівно взято з конспекту.',
        sourceSnippet: sentence.slice(0, 300),
      })),
    };
  }

  const questions = Array.from({ length: Math.min(count, Math.max(3, pool.length)) }, (_, index) => {
    const source = pool[index % pool.length];
    const sourceTokens = tokenize(source);
    const answer = sourceTokens.find((token) => terms.includes(token)) ?? terms[index % terms.length];

    // Дистрактори — інші реальні терміни конспекту, а не вигадані фрази.
    const distractors = terms.filter((term) => term !== answer).slice(index, index + 3);
    while (distractors.length < 3) {
      distractors.push(terms[(index + distractors.length + 3) % terms.length]);
    }

    const options = [answer, ...distractors.slice(0, 3)].map(
      (option) => option.charAt(0).toUpperCase() + option.slice(1),
    );

    // Перемішуємо детерміновано, щоб правильна відповідь не була завжди першою.
    const shift = index % 4;
    const rotated = [...options.slice(shift), ...options.slice(0, shift)];

    return {
      prompt: `Який термін пропущено: «${source.replace(new RegExp(answer, 'i'), '____')}»?`,
      options: rotated,
      correctIndex: rotated.findIndex((option) => option.toLowerCase() === answer.toLowerCase()),
      explanation: `Пропущено «${answer}» — саме це слово вжите у відповідному фрагменті конспекту.`,
      sourceSnippet: source.slice(0, 300),
    };
  });

  return { title: `Тест: ${title}`, questions };
}

export async function digestNote(
  userId: string,
  noteId: string,
): Promise<AiEnvelope<NoteDigest>> {
  const note = await assertNote(userId, noteId);
  const content = await noteContentWithAttachments(note.id, note.contentMd);

  if (content.trim().length < 80) {
    throw HttpError.badRequest('Конспект закороткий для конспектування (мінімум ~80 символів)');
  }

  const result = await runStructured({
    kind: 'NOTE_DIGEST',
    schema: noteDigestSchema,
    system: systemPrompts.tutor,
    user: noteDigestPrompt({ noteTitle: note.title, content }),
    fallback: () => heuristicDigest(note.title, content),
    cacheable: true,
    temperature: 0.3,
  });

  return { data: result.data, source: result.source, warning: result.warning };
}

function heuristicDigest(title: string, content: string): NoteDigest {
  const plain = content.replace(/[#*`>_]/g, ' ').replace(/\s+/g, ' ').trim();
  const sentences = plain.split(/(?<=[.!?])\s+/).filter((sentence) => sentence.length > 30);

  const frequencies = new Map<string, number>();
  for (const token of tokenize(plain)) {
    frequencies.set(token, (frequencies.get(token) ?? 0) + 1);
  }
  const topTerms = [...frequencies.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .filter(([, count]) => count > 1);

  return {
    tldr: sentences.slice(0, 3).join(' ') || plain.slice(0, 400),
    keywords: topTerms.map(([term, count]) => ({
      term,
      definition: `Зустрічається ${count} раз(ів) у конспекті «${title}». Уточніть визначення вручну або підключіть ШІ-провайдера.`,
    })),
    flashcards: sentences.slice(0, 6).map((sentence, index) => ({
      front: `Ключове твердження №${index + 1} з «${title}»?`,
      back: sentence.slice(0, 400),
    })),
  };
}

export async function recommendMedia(
  userId: string,
  input: { mood: string; availableMinutes: number; tone: string; limit: number },
): Promise<AiEnvelope<MediaRecommendation>> {
  const items = await prisma.mediaItem.findMany({ where: { userId } });
  const library = items.map(toMediaDto);

  const result = await runStructured({
    kind: 'MEDIA_RECOMMEND',
    schema: mediaRecommendationSchema,
    system: systemPrompts.curator,
    user: mediaRecommendPrompt({
      mood: input.mood,
      availableMinutes: input.availableMinutes,
      tone: input.tone,
      library: library.map((item) => ({
        id: item.id,
        title: item.title,
        type: item.type,
        status: item.status,
        rating: item.rating,
        tags: item.tags,
        format: item.format,
        minutesEstimate: item.minutesEstimate,
        review: item.review,
      })),
    }),
    fallback: () => heuristicMediaRecommendation(library, input),
    temperature: 0.6,
  });

  return { data: result.data, source: result.source, warning: result.warning };
}

function heuristicMediaRecommendation(
  library: {
    id: string;
    title: string;
    type: string;
    status: string;
    rating: number | null;
    tags: string[];
    format: string;
    minutesEstimate: number | null;
    review: string | null;
  }[],
  input: { mood: string; availableMinutes: number; tone: string; limit: number },
): MediaRecommendation {
  const moodTags: Record<string, string[]> = {
    TIRED: ['спокій', 'легке', 'calm', 'light'],
    ENERGISED: ['динаміка', 'екшн', 'active', 'fun'],
    STRESSED: ['затишок', 'cozy', 'calm', 'медитація'],
    CURIOUS: ['наука', 'документальне', 'science', 'історія'],
    BORED: ['нове', 'експеримент', 'fun', 'пригоди'],
  };

  const wanted = moodTags[input.mood] ?? [];
  const scored = library
    .filter((item) => item.status !== 'DONE')
    .map((item) => {
      let score = 0;
      if (item.rating) score += item.rating;
      if (item.tags.some((tag) => wanted.includes(tag.toLowerCase()))) score += 6;
      if (item.minutesEstimate && item.minutesEstimate <= input.availableMinutes) score += 4;
      if (item.format === 'ACTIVE' && input.mood === 'TIRED') score -= 3;
      if (item.format === 'PASSIVE' && input.mood === 'ENERGISED') score -= 2;
      return { item, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, input.limit);

  const passive = library.filter((item) => item.format === 'PASSIVE').length;
  const active = library.filter((item) => item.format === 'ACTIVE').length;

  return {
    tasteProfile: [
      library.length
        ? `У медіатеці ${library.length} елементів: ${passive} пасивних, ${active} активних.`
        : 'Медіатека порожня — додайте кілька елементів для точніших рекомендацій.',
      'Без ШІ-провайдера підбір базується на ваших оцінках, тегах і доступному часі.',
    ],
    picks: scored.map(({ item }) => ({
      mediaItemId: item.id,
      title: item.title,
      type: item.type as 'MOVIE' | 'BOOK' | 'GAME' | 'VIDEO',
      reason: `Підходить під настрій «${input.mood}» і ${input.availableMinutes} хв вільного часу.`,
      criteria: [
        item.rating ? `Ваша оцінка: ${item.rating}/10` : 'Ще без оцінки',
        item.minutesEstimate ? `~${item.minutesEstimate} хв` : 'Тривалість не вказана',
        item.format === 'ACTIVE' ? 'Активний відпочинок' : 'Пасивний відпочинок',
      ],
    })),
    balanceNote:
      active === 0
        ? 'У медіатеці лише пасивний відпочинок — додайте щось активне (прогулянка, спорт, гра), щоб уникнути виснаження.'
        : passive === 0
          ? 'Багато активного відпочинку — інколи варто дозволити собі спокійне відновлення.'
          : 'Баланс пасивного й активного відпочинку виглядає здоровим.',
  };
}

// ─────────────────────── Семантичний пошук ───────────────────────

export interface SemanticHit {
  noteId: string;
  title: string;
  subject: string;
  score: number;
  snippet: string;
}

export async function semanticSearch(
  userId: string,
  query: string,
  limit: number,
): Promise<{ hits: SemanticHit[]; provider: string }> {
  const notes = await prisma.note.findMany({
    where: { topic: { subject: { userId } } },
    select: {
      id: true,
      title: true,
      contentMd: true,
      embedding: true,
      topic: { select: { title: true, subject: { select: { title: true } } } },
    },
  });

  if (!notes.length) return { hits: [], provider: getAiProvider().name };

  const provider = getAiProvider();
  const queryVector = (await provider.embed(query)) ?? localEmbedding(query);

  // BM25 — основний сигнал: він стійкий до морфології та рідкісних термінів.
  const bm25 = normalizeScores(
    rankByBm25(
      query,
      notes.map((note) => ({ id: note.id, title: note.title, body: note.contentMd })),
    ),
  );

  const scored = notes.map((note) => {
    const stored = parseJson<number[] | null>(note.embedding, null);
    const vector = stored && stored.length ? stored : localEmbedding(`${note.title} ${note.contentMd}`);
    const similarity = cosineSimilarity(queryVector, vector);
    const lexical = bm25.get(note.id) ?? 0;

    return {
      noteId: note.id,
      title: note.title,
      subject: note.topic.subject.title,
      score: Number((lexical * 0.85 + similarity * 0.15).toFixed(4)),
      snippet: buildSnippet(note.contentMd, query),
    };
  });

  return {
    hits: scored
      .filter((hit) => hit.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit),
    provider: provider.name,
  };
}

function buildSnippet(content: string, query: string): string {
  const plain = content.replace(/[#*`>_]/g, ' ').replace(/\s+/g, ' ');
  const tokens = tokenize(query);
  const lower = plain.toLowerCase();

  for (const token of tokens) {
    const index = lower.indexOf(token);
    if (index !== -1) {
      const start = Math.max(0, index - 90);
      return `${start > 0 ? '…' : ''}${plain.slice(start, start + 220).trim()}…`;
    }
  }

  return `${plain.slice(0, 200).trim()}…`;
}

export async function suggestNoteLinks(
  userId: string,
  noteId: string,
): Promise<AiEnvelope<NoteLinks>> {
  const note = await assertNote(userId, noteId);

  const candidates = await prisma.note.findMany({
    where: { topic: { subject: { userId } }, id: { not: noteId } },
    take: 25,
    orderBy: { updatedAt: 'desc' },
    select: { id: true, title: true, contentMd: true },
  });

  if (!candidates.length) {
    return {
      data: { links: [] },
      source: 'fallback',
      warning: "Потрібно щонайменше два конспекти для пошуку зв'язків.",
    };
  }

  const result = await runStructured({
    kind: 'NOTE_LINKS',
    schema: noteLinksSchema,
    system: systemPrompts.tutor,
    user: noteLinksPrompt({
      current: { id: note.id, title: note.title, excerpt: note.contentMd },
      candidates: candidates.map((candidate) => ({
        id: candidate.id,
        title: candidate.title,
        excerpt: candidate.contentMd,
      })),
    }),
    fallback: () => {
      const currentTokens = new Set(tokenize(`${note.title} ${note.contentMd}`));
      const links = candidates
        .map((candidate) => {
          const tokens = tokenize(`${candidate.title} ${candidate.contentMd}`);
          const shared = tokens.filter((token) => currentTokens.has(token));
          const unique = new Set(shared).size;
          return { candidate, unique, shared };
        })
        .filter((entry) => entry.unique >= 3)
        .sort((a, b) => b.unique - a.unique)
        .slice(0, 5)
        .map((entry) => ({
          noteId: entry.candidate.id,
          title: entry.candidate.title,
          relation: 'RELATED' as const,
          reason: `Спільні ключові слова: ${[...new Set(entry.shared)].slice(0, 5).join(', ')}.`,
        }));

      return { links };
    },
    temperature: 0.3,
  });

  return { data: result.data, source: result.source, warning: result.warning };
}

/** Перебудова embeddings для всіх конспектів користувача (після зміни провайдера). */
export async function reindexNotes(userId: string): Promise<{ updated: number }> {
  const provider = getAiProvider();
  const notes = await prisma.note.findMany({
    where: { topic: { subject: { userId } } },
    select: { id: true, title: true, contentMd: true },
  });

  let updated = 0;
  for (const note of notes) {
    const text = `${note.title}\n${note.contentMd}`.slice(0, 8000);
    const vector = (await provider.embed(text)) ?? localEmbedding(text);
    await prisma.note.update({
      where: { id: note.id },
      data: { embedding: JSON.stringify(vector) },
    });
    updated += 1;
  }

  return { updated };
}

async function noteContentWithAttachments(noteId: string, contentMd: string): Promise<string> {
  const attachments = await prisma.attachment.findMany({
    where: { noteId, extractedText: { not: null } },
    select: { filename: true, extractedText: true },
  });

  const attachmentText = attachments
    .map((attachment) => `\n\n--- Файл: ${attachment.filename} ---\n${attachment.extractedText}`)
    .join('');

  return `${contentMd}${attachmentText}`;
}