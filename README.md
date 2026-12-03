# Balance Hub — платформа персонального менеджменту для навчання та відпочинку

Курсова робота: єдине середовище, що поєднує **планування**, **щоденник**, **навчання (конспекти)** і **відпочинок (медіатеку)** з ШІ-асистентом. Мета — баланс між навчальним навантаженням і відновленням.

![Стек](https://img.shields.io/badge/React-18-61dafb) ![Стек](https://img.shields.io/badge/TypeScript-strict-3178c6) ![Стек](https://img.shields.io/badge/Express-4-black) ![Стек](https://img.shields.io/badge/Prisma-5-2d3748)

## ▶ Відкрити застосунок

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/Valerysus/web2)
[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/Valerysus/web2?quickstart=1)

| Спосіб | Що відбувається | Час |
|---|---|---|
| **Deploy to Render** | Створює постійний сайт `https://balance-hub.onrender.com` (або інше вільне ім'я). Далі це звичайне посилання, яке можна комусь надіслати. | ~3–5 хв |
| **Open in Codespaces** | Піднімає хмарне середовище розробки й відкриває preview. URL тимчасовий, живе поки Codespace запущений. | ~1–2 хв |

Обидва варіанти самі виконують `npm install` → `.env` → `db:push` → `db:seed` → запуск. Нічого налаштовувати вручну не потрібно.

```
Пошта:  demo@balancehub.ua
Пароль: demo12345
```

> **Render, безкоштовний тариф:** інстанс засинає після 15 хв без запитів (перший перехід — ~30 с), а SQLite скидається при перезапуску. Це не ламає застосунок: при старті знову застосовується схема й демо-дані. Для постійного збереження — `plan: starter` + disk, інструкція в [render.yaml](./render.yaml).
>
> **Codespaces:** потрібен акаунт GitHub, квота для особистих акаунтів — 60 годин/місяць.

---

## Зміст

- [Можливості](#можливості)
- [Відкрити застосунок](#-відкрити-застосунок)
- [Швидкий старт](#швидкий-старт)
- [Демо-акаунт](#демо-акаунт)
- [Архітектура](#архітектура)
- [Модель даних](#модель-даних)
- [ШІ-підсистема](#ші-підсистема)
- [API](#api)
- [Тести](#тести)
- [Перехід на PostgreSQL](#перехід-на-postgresql)
- [Структура проєкту](#структура-проєкту)

---

## Можливості

### Планування та щоденник
- Планер задач: CRUD, пріоритети, дедлайни, категорії, статуси, прогрес, підзадачі з автоперерахунком прогресу.
- Календар (місяць/тиждень) з **drag & drop** задач між днями.
- Щоденник: записи за датою, оцінки настрою та енергії (1–5), підсумок дня, плани на завтра, теги, стрік ведення.
- ШІ: оцінка трудомісткості й декомпозиція задачі (з калібруванням за історією), виявлення перевантаження тижня та конфліктів дедлайнів, синтез інсайтів із щоденника.

### Освітній модуль
- Ієрархія **дисципліна → тема → конспект**, Markdown-редактор із живим переглядом.
- Завантаження файлів `.txt`, `.md`, `.pdf` (до 10 МБ) з витягуванням тексту для ШІ-контексту.
- ШІ: генерація тестів, пояснення помилок із посиланням на фрагмент конспекту, багаторівневе конспектування (TL;DR + словник + картки), семантичний пошук і підказки про тематичні зв'язки.
- Інтервальне повторення карток за **SM-2**.

### Медіатека
- Каталог фільмів, книг, ігор, відео: рейтинг 1–10, статус, відгук, обкладинка, теги, формат відпочинку (пасивний/активний).
- Фільтри, сортування, пошук, статистика.
- ШІ: підбір під настрій, доступний час і бажаний тон; аналіз смаків; підказки про баланс форматів відпочинку.

### Дизайн
Світла тема за замовчуванням + темна, згортуваний сайдбар, KPI-картки, графіки (Recharts), таблиці зі статус-чипами, skeleton-завантаження, порожні стани, адаптивність (десктоп/планшет/мобільний), шрифт Inter, акцент `#7C5CFC`.

---

## Швидкий старт

### Вимоги
- Node.js **≥ 20**
- npm **≥ 10**

### Варіант А — GitHub Codespaces (без локального встановлення)

Натисніть кнопку **Open in GitHub Codespaces** вище. Середовище піднімається автоматично:
`npm install` → `.env` → `db:push` → `db:seed` → `npm run dev`. Порт 5173 відкриється як preview.

Керування в Codespaces:

```bash
npm run dev        # перезапустити сервери
npm test           # тести
tail -f /tmp/balance-hub-dev.log   # лог dev-серверів
```

### Варіант Б — локально

#### 1. Встановлення

```bash
git clone https://github.com/Valerysus/web2.git
cd web2
npm install
```

#### 2. Змінні оточення

```bash
cp .env.example .env
```

За замовчуванням усе налаштовано для локального запуску з SQLite та **без ШІ-ключа** (працюють локальні евристики).

#### 3. База даних і демо-дані

```bash
npm run db:push    # створює server/prisma/dev.db за схемою Prisma
npm run db:seed    # наповнює демо-даними
```

#### 4. Запуск

```bash
npm run dev
```

- Клієнт: http://localhost:5173
- API: http://localhost:4000/api

Vite проксує `/api` на бекенд, тому CORS-налаштування для розробки не потрібні.

#### Продакшн-збірка

```bash
npm run build
NODE_ENV=production npm start
```

Сервер роздає зібраний клієнт із `client/dist` та API на одному порту.

---

## Демо-акаунт

```
Пошта:  demo@balancehub.ua
Пароль: demo12345
```

Seed створює 10 задач, 6 записів щоденника, 2 дисципліни з 3 конспектами, тест, 4 картки та 7 елементів медіатеки.

---

## Архітектура

```
┌─────────────────────────────┐        ┌──────────────────────────────┐
│  client (React + Vite)      │  /api  │  server (Express + TS)       │
│  TanStack Query · Router    │ ─────► │  routes → controllers →      │
│  Tailwind · Recharts        │        │  services → Prisma           │
└─────────────────────────────┘        └──────────────┬───────────────┘
                                                      │
                                       ┌──────────────▼───────────────┐
                                       │  ai/ (провайдер-абстракція)  │
                                       │  guard → cache → fallback    │
                                       └──────────────┬───────────────┘
                                                      │
                                       ┌──────────────▼───────────────┐
                                       │  SQLite / PostgreSQL         │
                                       └──────────────────────────────┘
```

**Ключові рішення:**

| Рішення | Обґрунтування |
|---|---|
| JWT access (15 хв) + refresh у httpOnly cookie | access-токен не лежить у localStorage; refresh ротується при кожному оновленні |
| Zod на межі HTTP | усі вхідні дані валідуються до сервісного шару; контролери отримують типізовані значення |
| Сервісний шар окремо від контролерів | бізнес-логіку можна тестувати без HTTP |
| SQLite у розробці | нульова конфігурація; схема сумісна з PostgreSQL |
| Статуси як `String` + Zod-енуми | SQLite не підтримує `enum`; валідація лишається строгою |
| Локальний ШІ-провайдер | застосунок повністю працездатний без ключа й без мережі |

---

## Модель даних

```
User ─┬─ RefreshToken
      ├─ Category ──── Task ──── Subtask
      ├─ DiaryEntry
      ├─ Subject ──── Topic ──── Note ─┬─ Attachment
      │                                ├─ Quiz ─┬─ Question
      │                                │        └─ QuizAttempt
      │                                └─ Flashcard
      ├─ MediaItem
      └─ AiInsight

AiCache (глобальний кеш ШІ-результатів)
```

**Зв'язки та індекси:**

| Модель | Зв'язки | Індекси / обмеження |
|---|---|---|
| `User` | 1—N до всіх користувацьких сутностей | `email` unique |
| `RefreshToken` | N—1 `User` (cascade) | `tokenHash` unique, `userId` |
| `Category` | N—1 `User`, 1—N `Task` | `(userId, name)` unique |
| `Task` | N—1 `User`, N—1 `Category` (set null), 1—N `Subtask` | `(userId, scheduledDate)`, `(userId, status)`, `(userId, dueDate)` |
| `Subtask` | N—1 `Task` (cascade) | `taskId` |
| `DiaryEntry` | N—1 `User` | `(userId, date)` unique |
| `Subject` | N—1 `User`, 1—N `Topic` | `userId` |
| `Topic` | N—1 `Subject` (cascade), 1—N `Note` | `subjectId` |
| `Note` | N—1 `Topic`, 1—N `Attachment`/`Quiz`/`Flashcard` | `topicId` |
| `Attachment` | N—1 `Note` (cascade) | `noteId` |
| `Quiz` | N—1 `Note`, 1—N `Question`/`QuizAttempt` | `noteId` |
| `Question` | N—1 `Quiz` (cascade) | `quizId` |
| `QuizAttempt` | N—1 `Quiz`, N—1 `User` | `(userId, createdAt)` |
| `Flashcard` | N—1 `User`, N—1 `Note` (set null) | `(userId, dueDate)` |
| `MediaItem` | N—1 `User` | `(userId, type, status)` |
| `AiCache` | — | `key` unique, `kind` |
| `AiInsight` | N—1 `User` | `(userId, kind)` |

Поля-масиви (`tags`, `keywords`, `options`, `answers`, `embedding`) зберігаються як JSON-рядки — це зберігає сумісність SQLite ↔ PostgreSQL без зміни схеми.

---

## ШІ-підсистема

### Провайдер-абстракція

```ts
interface AiProvider {
  readonly name: string;
  readonly model: string;
  complete(messages: AiMessage[], options?): Promise<string>;
  embed(text: string): Promise<number[] | null>;
}
```

Реалізації:
- `OpenAiProvider` — будь-який OpenAI-сумісний API (OpenAI, OpenRouter, Groq, Ollama).
- `LocalProvider` — офлайн-евристики, коли ключ не заданий.

Заміна провайдера — це лише зміна `.env`:

```env
AI_PROVIDER="openai"
AI_API_KEY="sk-..."
AI_BASE_URL="https://api.openai.com/v1"
AI_MODEL="gpt-4o-mini"
```

### Конвеєр відповіді

```
запит → кеш (sha256) → модель → валідація Zod
                          ↓ невалідно
                     repair-спроба
                          ↓ знову невалідно
                       fallback (локальна евристика)
```

Кожен ШІ-виклик повертає `{ data, source, warning? }`, де `source` — `model` | `cache` | `fallback`. Інтерфейс показує це користувачу.

### Людиноцентричний контроль

Усі результати — **чернетки**. Компонент `AiDraftPanel` показує кнопки «Прийняти / Редагувати / Ще раз / Відхилити». Запис у БД відбувається лише після підтвердження:

| Функція | Що застосовується після підтвердження |
|---|---|
| Декомпозиція задачі | `estimateMinutes` + підзадачі |
| Аналіз перевантаження | перенесення задачі на рекомендовану дату |
| Синтез щоденника | збереження в архів інсайтів |
| Генерація тесту | створення `Quiz` + `Question` |
| TL;DR і словник | `Note.tldr`, `Note.keywords` |
| Картки | `Flashcard` |
| Рекомендації медіа | нічого (лише перегляд) |

### Кешування

Ключ — `sha256(kind + model + system + user)`. Повторний запит із тим самим контентом не викликає модель. TTL — 30 днів.

### Rate limiting

| Група | Ліміт |
|---|---|
| `/api/*` загалом | 600 / 15 хв |
| `/api/ai/*` | 20 / 10 хв |
| `/api/auth/login`, `/register` | 30 / 15 хв |

### Семантичний пошук

- З ключем: embeddings провайдера + косинусна близькість.
- Без ключа: **BM25** з українським стемінгом та IDF-зважуванням (основний сигнал) + hash-embedding як додатковий.

---

## API

Усі ендпоінти, крім `/api/health` і `/api/auth/*`, вимагають `Authorization: Bearer <accessToken>`.

### Автентифікація
| Метод | Шлях | Опис |
|---|---|---|
| POST | `/api/auth/register` | Реєстрація (створює 3 базові категорії) |
| POST | `/api/auth/login` | Вхід |
| POST | `/api/auth/refresh` | Ротація refresh-токена (cookie) |
| POST | `/api/auth/logout` | Відкликання refresh-токена |
| GET/PATCH | `/api/auth/me` | Профіль |

### Планування
| Метод | Шлях | Опис |
|---|---|---|
| GET | `/api/dashboard` | KPI, навантаження тижня, активність, дедлайни |
| GET | `/api/search?q=` | Глобальний пошук |
| GET/POST | `/api/tasks` | Список (фільтри) / створення |
| GET/PATCH/DELETE | `/api/tasks/:id` | Читання / оновлення / видалення |
| PATCH | `/api/tasks/:id/move` | Drag & drop (дата + позиція) |
| PATCH | `/api/tasks/:id/subtasks/:subtaskId` | Перемикання підзадачі |
| GET | `/api/tasks/calendar?from=&to=` | Задачі для календаря |
| GET/POST/PATCH/DELETE | `/api/tasks/categories` | Категорії |
| GET/PUT/DELETE | `/api/diary` | Щоденник (upsert за датою) |
| GET | `/api/diary/streak` | Стрік |

### Навчання
| Метод | Шлях | Опис |
|---|---|---|
| GET/POST/PATCH/DELETE | `/api/study/subjects` | Дисципліни |
| POST/DELETE | `/api/study/topics` | Теми |
| GET/POST/PATCH/DELETE | `/api/study/notes` | Конспекти |
| POST | `/api/study/notes/:id/attachments` | Завантаження файлу (multipart) |
| GET | `/api/quizzes/:id` | Тест |
| POST | `/api/quizzes/:id/submit` | Проходження + розбір помилок |
| GET/POST | `/api/flashcards` | Картки |
| POST | `/api/flashcards/:id/review` | Оцінка SM-2 (0–5) |

### Медіатека
| Метод | Шлях | Опис |
|---|---|---|
| GET/POST | `/api/media` | Список / створення |
| GET | `/api/media/stats` | Агрегати |
| PATCH/DELETE | `/api/media/:id` | Оновлення / видалення |

### ШІ
| Метод | Шлях | Опис |
|---|---|---|
| POST | `/api/ai/task-breakdown` | Оцінка + декомпозиція |
| POST | `/api/ai/overload` | Аналіз тижня |
| POST | `/api/ai/diary-synthesis` | Синтез щоденника |
| POST | `/api/ai/quiz` | Генерація тесту (чернетка) |
| POST | `/api/ai/quiz/save` | Збереження після підтвердження |
| POST | `/api/ai/note-digest` | TL;DR + словник + картки |
| POST | `/api/ai/note-digest/apply` | Застосування до конспекту |
| POST | `/api/ai/flashcards/save` | Збереження карток |
| POST | `/api/ai/media-recommend` | Рекомендації |
| GET | `/api/ai/semantic-search?q=` | Семантичний пошук |
| POST | `/api/ai/note-links` | Тематичні зв'язки |
| POST | `/api/ai/reindex` | Перебудова embeddings |
| GET/POST | `/api/ai/insights` | Архів інсайтів |

---

## Тести

```bash
npm test
```

Покрито критичну логіку (32 тести):

| Файл | Що перевіряється |
|---|---|
| `server/src/services/srs.test.ts` | SM-2: інтервали 1/6 днів, множення на ease factor, обнулення серії при провалі, межі 1.3–2.8 |
| `server/src/services/overload.test.ts` | Виявлення перевантаження дня/тижня, конфлікти дедлайнів, рекомендації перенесення, ігнорування завершених задач |
| `server/src/ai/guard.test.ts` | Парсер JSON (markdown-обгортка, текст навколо), валідація схемою, стемінг, BM25-ранжування |

---

## Перехід на PostgreSQL

1. У `server/prisma/schema.prisma` змініть провайдер:

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

2. Оновіть `.env`:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/balance_hub?schema=public"
```

3. Застосуйте схему:

```bash
npm run db:push
npm run db:seed
```

Схема не використовує SQLite-специфічних конструкцій, тому міграція не потребує змін коду.

---

## Структура проєкту

```
web2/
├─ package.json                 # npm workspaces + спільні скрипти
├─ .env.example
├─ server/
│  ├─ prisma/
│  │  ├─ schema.prisma
│  │  └─ seed.ts
│  └─ src/
│     ├─ index.ts               # точка входу
│     ├─ app.ts                 # Express-застосунок
│     ├─ routes/                # маршрути + валідація
│     ├─ controllers/           # HTTP ↔ service
│     ├─ services/              # бізнес-логіка
│     │  ├─ srs.ts              # SM-2
│     │  ├─ overload.ts         # аналіз навантаження
│     │  ├─ search.ts           # BM25
│     │  └─ ai.service.ts       # оркестрація ШІ
│     ├─ ai/
│     │  ├─ provider.ts         # фабрика провайдера
│     │  ├─ openai.provider.ts
│     │  ├─ local.provider.ts
│     │  ├─ guard.ts            # retry + валідація + fallback
│     │  ├─ cache.ts
│     │  ├─ prompts.ts
│     │  ├─ schemas.ts          # Zod-схеми відповідей моделі
│     │  └─ text.ts             # токенізація + стемінг
│     ├─ schemas/               # Zod-контракти запитів
│     ├─ middleware/            # auth, validate, rateLimit, upload, errors
│     └─ lib/                   # prisma, jwt, env, date, json, pdf-text
└─ client/
   └─ src/
      ├─ pages/                 # 12 сторінок
      ├─ components/
      │  ├─ layout/             # Sidebar, Topbar, AppLayout
      │  ├─ ui/                 # Button, Card, Badge, Modal, Skeleton…
      │  ├─ charts/             # Recharts-обгортки
      │  ├─ tasks/              # TaskFormModal, TaskRow
      │  └─ ai/                 # AiDraftPanel, AiErrorNotice
      ├─ hooks/                 # useAuth, useTheme, useToast
      ├─ api/                   # client.ts, endpoints.ts
      ├─ types/                 # спільні типи
      └─ lib/                   # утиліти форматування
```

---

## Ліцензія

Навчальний проєкт (курсова робота).