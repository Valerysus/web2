import { existsSync } from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

for (const candidate of [path.resolve(process.cwd(), '.env'), path.resolve(process.cwd(), '../.env')]) {
  if (existsSync(candidate)) dotenv.config({ path: candidate });
}

const prisma = new PrismaClient();

const DAY = 86_400_000;

function day(offset: number): Date {
  const now = new Date();
  const utc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return new Date(utc + offset * DAY);
}

async function main(): Promise<void> {
  const email = 'demo@balancehub.ua';
  const password = 'demo12345';

  await prisma.user.deleteMany({ where: { email } });

  const user = await prisma.user.create({
    data: {
      email,
      name: 'Олена Ковальчук',
      passwordHash: await bcrypt.hash(password, 10),
      avatarUrl: null,
    },
  });

  const [study, personal, rest] = await Promise.all(
    [
      { name: 'Навчання', color: '#7C5CFC' },
      { name: 'Особисте', color: '#22C55E' },
      { name: 'Відпочинок', color: '#F59E0B' },
    ].map((category) => prisma.category.create({ data: { ...category, userId: user.id } })),
  );

  // ── Задачі ────────────────────────────────────────────────────
  const taskSeeds = [
    {
      title: 'Курсова: розділ «Аналіз вимог»',
      description: 'Описати функціональні та нефункціональні вимоги до платформи.',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      categoryId: study.id,
      dueDate: day(2),
      scheduledDate: day(0),
      estimateMinutes: 180,
      actualMinutes: 90,
      progress: 45,
      subtasks: [
        { title: 'Зібрати вимоги до планувальника', isDone: true },
        { title: 'Описати модуль навчання', isDone: false },
        { title: 'Оформити діаграму варіантів використання', isDone: false },
      ],
    },
    {
      title: 'Підготуватися до колоквіуму з баз даних',
      description: 'Нормалізація, індекси, транзакції та рівні ізоляції.',
      status: 'PLANNED',
      priority: 'HIGH',
      categoryId: study.id,
      dueDate: day(1),
      scheduledDate: day(1),
      estimateMinutes: 150,
      progress: 0,
      subtasks: [
        { title: 'Повторити 1НФ–3НФ', isDone: false },
        { title: 'Розібрати приклади індексів', isDone: false },
      ],
    },
    {
      title: 'Лабораторна з алгоритмів',
      description: 'Реалізувати бінарне дерево пошуку та порівняти з хеш-таблицею.',
      status: 'PLANNED',
      priority: 'MEDIUM',
      categoryId: study.id,
      dueDate: day(4),
      scheduledDate: day(3),
      estimateMinutes: 120,
      progress: 0,
      subtasks: [],
    },
    {
      title: 'Здати звіт з практики',
      description: 'Фінальна версія з підписами.',
      status: 'PLANNED',
      priority: 'HIGH',
      categoryId: study.id,
      dueDate: day(-2),
      scheduledDate: day(-2),
      estimateMinutes: 60,
      progress: 20,
      subtasks: [],
    },
    {
      title: 'Записатися до лікаря',
      status: 'DONE',
      priority: 'MEDIUM',
      categoryId: personal.id,
      dueDate: day(-1),
      scheduledDate: day(-1),
      estimateMinutes: 20,
      actualMinutes: 25,
      progress: 100,
      completedAt: day(-1),
      subtasks: [],
    },
    {
      title: 'Прибрати робоче місце',
      status: 'DONE',
      priority: 'LOW',
      categoryId: personal.id,
      dueDate: day(-3),
      scheduledDate: day(-3),
      estimateMinutes: 40,
      actualMinutes: 55,
      progress: 100,
      completedAt: day(-3),
      subtasks: [],
    },
    {
      title: 'Прочитати 40 сторінок «Чистого коду»',
      status: 'IN_PROGRESS',
      priority: 'LOW',
      categoryId: rest.id,
      dueDate: day(5),
      scheduledDate: day(2),
      estimateMinutes: 60,
      progress: 50,
      subtasks: [],
    },
    {
      title: 'Прогулянка в парку без телефона',
      status: 'PLANNED',
      priority: 'MEDIUM',
      categoryId: rest.id,
      dueDate: day(0),
      scheduledDate: day(0),
      estimateMinutes: 45,
      progress: 0,
      subtasks: [],
    },
    {
      title: 'Підготувати презентацію проєкту',
      status: 'PLANNED',
      priority: 'HIGH',
      categoryId: study.id,
      dueDate: day(6),
      scheduledDate: day(4),
      estimateMinutes: 200,
      progress: 0,
      subtasks: [
        { title: 'Структура слайдів', isDone: false },
        { title: 'Демо-сценарій', isDone: false },
      ],
    },
    {
      title: 'Оновити резюме',
      status: 'PLANNED',
      priority: 'LOW',
      categoryId: personal.id,
      dueDate: day(9),
      scheduledDate: null,
      estimateMinutes: 90,
      progress: 0,
      subtasks: [],
    },
  ];

  for (const [index, seed] of taskSeeds.entries()) {
    const { subtasks, ...data } = seed;
    await prisma.task.create({
      data: {
        ...data,
        userId: user.id,
        position: index,
        subtasks: {
          create: subtasks.map((subtask, order) => ({ ...subtask, order })),
        },
      },
    });
  }

  // ── Щоденник ──────────────────────────────────────────────────
  const diarySeeds = [
    {
      offset: 0,
      content:
        'День почався з кави й розбору вимог до курсової. Дві години фокусу дали більше, ніж учорашні чотири з перервами на телефон. Увечері — прогулянка, голова стала яснішою.',
      mood: 4,
      energy: 3,
      tags: ['фокус', 'прогулянка'],
      summary: 'Продуктивний ранок, втома після обіду.',
      tomorrowPlan: 'Закінчити розділ вимог і повторити нормалізацію.',
    },
    {
      offset: -1,
      content:
        'Багато дрібних справ, жодної великої. Відчуваю розсіяність. Допомогла 20-хвилинна перерва без екрана.',
      mood: 3,
      energy: 2,
      tags: ['втома', 'перерва'],
      summary: 'Дрібні задачі виснажили більше, ніж очікувалось.',
      tomorrowPlan: 'Одна велика задача зранку, без соцмереж.',
    },
    {
      offset: -2,
      content:
        'Здав звіт з практики — полегшення. Увечері дивився легкий серіал, це допомогло перемкнутися.',
      mood: 5,
      energy: 4,
      tags: ['завершення', 'відпочинок'],
      summary: 'Закриття великої задачі дало прилив енергії.',
      tomorrowPlan: 'Почати підготовку до колоквіуму.',
    },
    {
      offset: -3,
      content:
        'Прибирання й дрібні побутові справи. Мало навчання, але це було потрібно. Сон був поганий.',
      mood: 3,
      energy: 2,
      tags: ['побут', 'поганий сон'],
      summary: 'Відновлення після насиченого тижня.',
      tomorrowPlan: 'Лягти до 23:00.',
    },
    {
      offset: -4,
      content:
        'Інтенсивна сесія з алгоритмів — 3 години. Наприкінці важко було тримати концентрацію, варто було розбити на дві частини.',
      mood: 4,
      energy: 2,
      tags: ['навчання', 'перевантаження'],
      summary: 'Довгі блоки без перерв знижують якість.',
      tomorrowPlan: 'Працювати блоками по 45 хвилин.',
    },
    {
      offset: -5,
      content: 'Спокійний день. Читав, гуляв, готував. Енергія рівна.',
      mood: 4,
      energy: 4,
      tags: ['відпочинок', 'читання'],
      summary: 'Збалансований день відпочинку.',
      tomorrowPlan: 'Повернутися до навчання.',
    },
  ];

  for (const entry of diarySeeds) {
    await prisma.diaryEntry.create({
      data: {
        userId: user.id,
        date: day(entry.offset),
        content: entry.content,
        mood: entry.mood,
        energy: entry.energy,
        summary: entry.summary,
        tomorrowPlan: entry.tomorrowPlan,
        tags: JSON.stringify(entry.tags),
      },
    });
  }

  // ── Освітній модуль ───────────────────────────────────────────
  const dbSubject = await prisma.subject.create({
    data: {
      userId: user.id,
      title: 'Бази даних',
      description: 'Реляційні СУБД, нормалізація, індекси, транзакції.',
      color: '#7C5CFC',
      order: 0,
    },
  });

  const algoSubject = await prisma.subject.create({
    data: {
      userId: user.id,
      title: 'Алгоритми та структури даних',
      description: 'Складність, дерева, графи, сортування.',
      color: '#22C55E',
      order: 1,
    },
  });

  const normalizationTopic = await prisma.topic.create({
    data: { subjectId: dbSubject.id, title: 'Нормалізація', order: 0 },
  });
  const indexTopic = await prisma.topic.create({
    data: { subjectId: dbSubject.id, title: 'Індекси та продуктивність', order: 1 },
  });
  const treeTopic = await prisma.topic.create({
    data: { subjectId: algoSubject.id, title: 'Дерева пошуку', order: 0 },
  });

  const normalizationNote = await prisma.note.create({
    data: {
      topicId: normalizationTopic.id,
      title: 'Нормальні форми: 1НФ, 2НФ, 3НФ',
      contentMd: `# Нормальні форми

## 1НФ — перша нормальна форма
Таблиця перебуває в 1НФ, якщо всі атрибути атомарні: у клітинці одне значення, без списків і повторюваних груп.
Порушення: колонка «телефони» з кількома номерами через кому.

## 2НФ — друга нормальна форма
Таблиця в 1НФ і кожен неключовий атрибут повністю залежить від усього складеного первинного ключа.
Порушення: у таблиці «Замовлення_Товари» назва товару залежить лише від id товару, а не від пари (замовлення, товар).

## 3НФ — третя нормальна форма
Таблиця в 2НФ і немає транзитивних залежностей: неключовий атрибут не залежить від іншого неключового.
Порушення: у таблиці «Студент» зберігається назва групи й назва факультету, хоча факультет залежить від групи.

## Навіщо це потрібно
- менше дублювання даних;
- простіше оновлювати без аномалій;
- передбачувані запити.

Денормалізація — свідомий компроміс заради швидкості читання, її застосовують після вимірювань.`,
      tldr: '1НФ — атомарні значення; 2НФ — повна залежність від складеного ключа; 3НФ — відсутність транзитивних залежностей. Нормалізація зменшує дублювання й аномалії оновлення.',
      keywords: JSON.stringify([
        { term: 'Атомарність', definition: 'Одне неподільне значення в клітинці таблиці.' },
        { term: 'Транзитивна залежність', definition: 'Неключовий атрибут залежить від іншого неключового атрибута.' },
        { term: 'Денормалізація', definition: 'Свідоме дублювання даних заради швидкості читання.' },
      ]),
    },
  });

  const indexNote = await prisma.note.create({
    data: {
      topicId: indexTopic.id,
      title: 'Індекси: B-tree та складений індекс',
      contentMd: `# Індекси

Індекс — допоміжна структура, що прискорює пошук рядків за умовою.

## B-tree
Збалансоване дерево, де кожен вузол містить кілька ключів. Складність пошуку — O(log n).
Підходить для рівності та діапазонів (BETWEEN, >, <).

## Складений індекс
Індекс за кількома колонками. Працює за правилом найлівішого префікса: індекс (user_id, created_at) допоможе запиту WHERE user_id = ? AND created_at > ?, але не запиту лише за created_at.

## Коли індекс шкодить
- часті вставки й оновлення: кожен індекс треба підтримувати;
- низька селективність (наприклад, колонка is_active з двома значеннями);
- зайві індекси збільшують розмір БД.

## Перевірка
EXPLAIN ANALYZE показує, чи використано індекс і скільки рядків переглянуто.`,
      tldr: 'B-tree індекс дає O(log n) для рівності й діапазонів. Складений індекс працює за найлівішим префіксом. Зайві індекси сповільнюють запис.',
      keywords: JSON.stringify([
        { term: 'B-tree', definition: 'Збалансоване дерево пошуку, базовий тип індексу в більшості СУБД.' },
        { term: 'Найлівіший префікс', definition: 'Правило, за яким складений індекс використовується лише з першої колонки.' },
      ]),
    },
  });

  const treeNote = await prisma.note.create({
    data: {
      topicId: treeTopic.id,
      title: 'Бінарне дерево пошуку',
      contentMd: `# Бінарне дерево пошуку (BST)

Властивість: для кожного вузла всі значення лівого піддерева менші, а правого — більші.

## Операції
- пошук — O(h), де h — висота;
- вставка — O(h);
- видалення — O(h), три випадки: лист, один нащадок, два нащадки.

## Проблема виродження
Якщо вставляти відсортовані дані, дерево стає списком із h = n. Тому використовують балансування: AVL або червоно-чорні дерева, де h = O(log n).

## Порівняння з хеш-таблицею
Хеш-таблиця дає O(1) у середньому, але не підтримує впорядкований обхід і діапазонні запити. BST підтримує.`,
      tldr: 'BST дає O(h) на операції; без балансування вироджується в список. AVL і червоно-чорні дерева тримають h = O(log n).',
      keywords: JSON.stringify([
        { term: 'Висота дерева', definition: 'Максимальна кількість ребер від кореня до листка.' },
        { term: 'Балансування', definition: 'Підтримка висоти дерева на рівні O(log n) після змін.' },
      ]),
    },
  });

  // ── Тест ──────────────────────────────────────────────────────
  await prisma.quiz.create({
    data: {
      noteId: normalizationNote.id,
      title: 'Нормальні форми — перевірка',
      difficulty: 'MEDIUM',
      questions: {
        create: [
          {
            prompt: 'Що вимагає перша нормальна форма (1НФ)?',
            options: JSON.stringify([
              'Атомарні значення в кожній клітинці',
              'Відсутність транзитивних залежностей',
              'Повну залежність від складеного ключа',
              'Наявність зовнішніх ключів',
            ]),
            correctIndex: 0,
            explanation: '1НФ вимагає, щоб усі атрибути були атомарними — без списків і повторюваних груп.',
            sourceSnippet: 'Таблиця перебуває в 1НФ, якщо всі атрибути атомарні: у клітинці одне значення.',
            order: 0,
          },
          {
            prompt: 'Яка форма усуває транзитивні залежності?',
            options: JSON.stringify(['1НФ', '2НФ', '3НФ', 'BCNF']),
            correctIndex: 2,
            explanation: '3НФ вимагає відсутності транзитивних залежностей між неключовими атрибутами.',
            sourceSnippet: 'Таблиця в 2НФ і немає транзитивних залежностей.',
            order: 1,
          },
          {
            prompt: 'Що таке денормалізація?',
            options: JSON.stringify([
              'Помилка проєктування',
              'Свідоме дублювання даних заради швидкості',
              'Видалення всіх індексів',
              'Перехід до NoSQL',
            ]),
            correctIndex: 1,
            explanation: 'Денормалізація — компроміс: дублювання даних для прискорення читання.',
            sourceSnippet: 'Денормалізація — свідомий компроміс заради швидкості читання.',
            order: 2,
          },
        ],
      },
    },
  });

  // ── Картки ────────────────────────────────────────────────────
  await prisma.flashcard.createMany({
    data: [
      {
        userId: user.id,
        noteId: normalizationNote.id,
        front: 'Що таке транзитивна залежність?',
        back: 'Ситуація, коли неключовий атрибут залежить від іншого неключового атрибута, а не від ключа.',
        dueDate: day(0),
      },
      {
        userId: user.id,
        noteId: indexNote.id,
        front: 'Правило найлівішого префікса',
        back: 'Складений індекс (a, b) використовується для умов на a та на a+b, але не для умов лише на b.',
        dueDate: day(0),
      },
      {
        userId: user.id,
        noteId: treeNote.id,
        front: 'Складність пошуку в BST',
        back: 'O(h), де h — висота дерева. Для збалансованого дерева h = O(log n).',
        dueDate: day(1),
      },
      {
        userId: user.id,
        noteId: treeNote.id,
        front: 'Чому BST може виродитися в список?',
        back: 'Якщо вставляти вже відсортовані дані, кожен новий вузол стає правим нащадком, і висота дорівнює n.',
        dueDate: day(2),
      },
    ],
  });

  // ── Медіатека ─────────────────────────────────────────────────
  await prisma.mediaItem.createMany({
    data: [
      {
        userId: user.id,
        type: 'MOVIE',
        title: 'Прибуття',
        creator: 'Дені Вільнев',
        status: 'DONE',
        rating: 9,
        review: 'Тиха наукова фантастика про мову й час. Ідеально для вечора після насиченого дня.',
        tags: JSON.stringify(['фантастика', 'спокій', 'роздуми']),
        format: 'PASSIVE',
        minutesEstimate: 116,
        coverUrl: 'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=400',
      },
      {
        userId: user.id,
        type: 'BOOK',
        title: 'Чистий код',
        creator: 'Роберт Мартін',
        status: 'IN_PROGRESS',
        rating: 8,
        review: 'Практичні поради, які одразу хочеться застосувати. Читаю по розділу на день.',
        tags: JSON.stringify(['програмування', 'навчання']),
        format: 'PASSIVE',
        minutesEstimate: 60,
        coverUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400',
      },
      {
        userId: user.id,
        type: 'GAME',
        title: 'Stardew Valley',
        creator: 'ConcernedApe',
        status: 'IN_PROGRESS',
        rating: 9,
        review: 'Засідаю на 40 хвилин і відпочиваю головою. Дуже заспокійлива.',
        tags: JSON.stringify(['затишок', 'симулятор', 'спокій']),
        format: 'ACTIVE',
        minutesEstimate: 45,
        coverUrl: 'https://images.unsplash.com/photo-1552820728-8b83bb6b773f?w=400',
      },
      {
        userId: user.id,
        type: 'VIDEO',
        title: 'Курс з алгоритмів (лекція 4)',
        creator: 'MIT OpenCourseWare',
        status: 'PLANNED',
        rating: null,
        review: null,
        tags: JSON.stringify(['навчання', 'алгоритми']),
        format: 'PASSIVE',
        minutesEstimate: 50,
        coverUrl: null,
      },
      {
        userId: user.id,
        type: 'MOVIE',
        title: 'Дюна: Частина друга',
        creator: 'Дені Вільнев',
        status: 'PLANNED',
        rating: null,
        review: null,
        tags: JSON.stringify(['епік', 'фантастика']),
        format: 'PASSIVE',
        minutesEstimate: 166,
        coverUrl: 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=400',
      },
      {
        userId: user.id,
        type: 'BOOK',
        title: 'Атомні звички',
        creator: 'Джеймс Клір',
        status: 'DONE',
        rating: 7,
        review: 'Корисні ідеї про середовище й маленькі кроки, хоча приклади повторюються.',
        tags: JSON.stringify(['звички', 'продуктивність']),
        format: 'PASSIVE',
        minutesEstimate: 90,
        coverUrl: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=400',
      },
      {
        userId: user.id,
        type: 'GAME',
        title: 'Прогулянка містом (активний відпочинок)',
        creator: null,
        status: 'PLANNED',
        rating: null,
        review: null,
        tags: JSON.stringify(['активний', 'прогулянка']),
        format: 'ACTIVE',
        minutesEstimate: 60,
        coverUrl: null,
      },
    ],
  });

  // ── Embeddings для семантичного пошуку ────────────────────────
  const { localEmbedding } = await import('../src/ai/local.provider.js');
  for (const note of [normalizationNote, indexNote, treeNote]) {
    await prisma.note.update({
      where: { id: note.id },
      data: { embedding: JSON.stringify(localEmbedding(`${note.title} ${note.contentMd}`)) },
    });
  }

  console.log('\n  Seed завершено.');
  console.log(`  Демо-акаунт: ${email} / ${password}\n`);
}

main()
  .catch((error) => {
    console.error('Помилка seed:', error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());