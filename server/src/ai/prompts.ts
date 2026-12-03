/**
 * Промпти зібрані в одному місці: легше змінювати тон і формат,
 * не торкаючись бізнес-логіки.
 */

const JSON_RULE =
  'Відповідай ВИКЛЮЧНО валідним JSON без markdown-обгортки, коментарів і тексту поза JSON.';

export const systemPrompts = {
  planner: `Ти — асистент планування для студента. Допомагаєш реалістично оцінювати час і декомпозувати задачі.
Враховуй, що людина вчиться і потребує відпочинку. Не пропонуй більше 6 годин фокус-роботи на день.
${JSON_RULE}`,
  coach: `Ти — тактовний коуч з продуктивності. Аналізуєш щоденник і навантаження без осуду.
Пишеш українською, конкретно й коротко. ${JSON_RULE}`,
  tutor: `Ти — викладач, який створює навчальні матеріали з конспекту студента.
Спирайся ЛИШЕ на наданий текст, не вигадуй фактів. ${JSON_RULE}`,
  curator: `Ти — куратор відпочинку. Підбираєш медіа під настрій, час і смак людини.
Піклуєшся про баланс пасивного й активного відпочинку. ${JSON_RULE}`,
} as const;

export function taskBreakdownPrompt(input: {
  title: string;
  description?: string | null;
  dueDate?: string | null;
  history: { title: string; estimateMinutes: number | null; actualMinutes: number | null }[];
}): string {
  const history = input.history.length
    ? input.history
        .map(
          (h) =>
            `- "${h.title}": оцінка ${h.estimateMinutes ?? '—'} хв, факт ${h.actualMinutes ?? '—'} хв`,
        )
        .join('\n')
    : 'Історії виконаних задач ще немає.';

  return `Задача: "${input.title}"
Опис: ${input.description?.trim() || '—'}
Дедлайн: ${input.dueDate ?? '—'}

Історія схожих виконаних задач (для калібрування оцінки):
${history}

Поверни JSON:
{
  "estimateMinutes": число (реалістична оцінка всього),
  "complexity": "LOW" | "MEDIUM" | "HIGH",
  "steps": [{ "title": "послідовний підкрок", "minutes": число, "rationale": "чому саме так" }],
  "risks": ["ризик переоцінки/недооцінки"]
}`;
}

export function overloadPrompt(input: {
  weekStart: string;
  capacityMinutesPerDay: number;
  tasks: { id: string; title: string; priority: string; dueDate: string | null; scheduledDate: string | null; estimateMinutes: number | null }[];
}): string {
  const tasks = input.tasks
    .map(
      (t) =>
        `- id=${t.id} "${t.title}" пріоритет=${t.priority} дедлайн=${t.dueDate ?? '—'} заплановано=${t.scheduledDate ?? '—'} оцінка=${t.estimateMinutes ?? '—'} хв`,
    )
    .join('\n');

  return `Тиждень починається ${input.weekStart}. Реалістична місткість: ${input.capacityMinutesPerDay} хв фокус-роботи на день.

Задачі тижня:
${tasks || 'Задач немає.'}

Поверни JSON:
{
  "overloaded": boolean,
  "loadPercent": число (0-400, відсоток від місткості),
  "conflicts": [{ "taskIds": ["id"], "reason": "у чому конфлікт" }],
  "suggestions": [{ "taskId": "id", "action": "RESCHEDULE"|"SPLIT"|"DROP"|"KEEP", "toDate": "YYYY-MM-DD"|null, "reason": "..." }],
  "summary": "1-2 речення"
}`;
}

export function diarySynthesisPrompt(input: {
  question: string;
  entries: { date: string; content: string; mood: number | null; energy: number | null; tags: string[] }[];
  completedTasks: number;
  streakDays: number;
}): string {
  const entries = input.entries
    .map(
      (e) =>
        `[${e.date}] настрій=${e.mood ?? '—'} енергія=${e.energy ?? '—'} теги=${e.tags.join(', ') || '—'}\n${e.content.slice(0, 1200)}`,
    )
    .join('\n\n');

  return `Запит користувача: "${input.question}"
Завершених задач за період: ${input.completedTasks}. Стрік ведення щоденника: ${input.streakDays} дн.

Записи щоденника:
${entries || 'Записів немає.'}

Поверни JSON:
{
  "summary": "стислий синтез",
  "patterns": ["патерн продуктивності"],
  "fatigueFactors": ["чинник втоми"],
  "habitProgress": ["прогрес у звичках"],
  "recommendations": ["практична порада"]
}`;
}

export function quizPrompt(input: {
  noteTitle: string;
  content: string;
  questionCount: number;
  difficulty: string;
}): string {
  return `Конспект "${input.noteTitle}" (складність тесту: ${input.difficulty}):
"""
${input.content.slice(0, 12_000)}
"""

Створи ${input.questionCount} питань з 4 варіантами відповіді. Рівно одна правильна.
Поверни JSON:
{
  "title": "назва тесту",
  "questions": [{
    "prompt": "питання",
    "options": ["A", "B", "C", "D"],
    "correctIndex": 0,
    "explanation": "чому це правильно",
    "sourceSnippet": "точна цитата з конспекту для повторення"
  }]
}`;
}

export function noteDigestPrompt(input: { noteTitle: string; content: string }): string {
  return `Конспект "${input.noteTitle}":
"""
${input.content.slice(0, 12_000)}
"""

Поверни JSON:
{
  "tldr": "3-5 речень головного",
  "keywords": [{ "term": "термін", "definition": "пояснення простими словами" }],
  "flashcards": [{ "front": "питання", "back": "відповідь" }]
}`;
}

export function mediaRecommendPrompt(input: {
  mood: string;
  availableMinutes: number;
  tone: string;
  library: { id: string; title: string; type: string; status: string; rating: number | null; tags: string[]; format: string; minutesEstimate: number | null; review: string | null }[];
}): string {
  const library = input.library
    .map(
      (m) =>
        `- id=${m.id} "${m.title}" тип=${m.type} статус=${m.status} оцінка=${m.rating ?? '—'} формат=${m.format} теги=${m.tags.join(', ') || '—'} тривалість=${m.minutesEstimate ?? '—'} хв відгук=${(m.review ?? '').slice(0, 200) || '—'}`,
    )
    .join('\n');

  return `Настрій: ${input.mood}. Доступно часу: ${input.availableMinutes} хв. Бажаний тон: ${input.tone}.

Медіатека користувача:
${library || 'Порожня.'}

Поверни JSON:
{
  "tasteProfile": ["риса смаку"],
  "picks": [{ "mediaItemId": "id або null", "title": "...", "type": "MOVIE"|"BOOK"|"GAME"|"VIDEO", "reason": "...", "criteria": ["критерій"] }],
  "balanceNote": "м'яка підказка про баланс пасивного/активного відпочинку"
}`;
}

export function noteLinksPrompt(input: {
  current: { id: string; title: string; excerpt: string };
  candidates: { id: string; title: string; excerpt: string }[];
}): string {
  const candidates = input.candidates
    .map((c) => `- id=${c.id} "${c.title}": ${c.excerpt.slice(0, 300)}`)
    .join('\n');

  return `Поточний конспект "${input.current.title}": ${input.current.excerpt.slice(0, 800)}

Інші конспекти:
${candidates || 'Немає.'}

Поверни JSON:
{ "links": [{ "noteId": "id", "title": "...", "relation": "PREREQUISITE"|"RELATED"|"CONTRAST"|"EXAMPLE", "reason": "..." }] }`;
}