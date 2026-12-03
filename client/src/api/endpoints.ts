import { request, uploadFile } from './client';
import type {
  AiEnvelope,
  Category,
  DashboardData,
  DiaryEntry,
  DiarySynthesis,
  Flashcard,
  MediaItem,
  MediaRecommendation,
  MediaStats,
  Note,
  NoteDigest,
  NoteLinks,
  NoteSummary,
  OverloadAnalysis,
  Quiz,
  QuizPayload,
  QuizResult,
  SearchResult,
  SemanticHit,
  Subject,
  SubjectTree,
  Task,
  TaskBreakdown,
  User,
} from '@/types';

// ── Auth ────────────────────────────────────────────────────────
export const authApi = {
  register: (body: { name: string; email: string; password: string }) =>
    request<{ user: User; accessToken: string }>('/auth/register', { method: 'POST', body, skipRefresh: true }),
  login: (body: { email: string; password: string }) =>
    request<{ user: User; accessToken: string }>('/auth/login', { method: 'POST', body, skipRefresh: true }),
  logout: () => request<void>('/auth/logout', { method: 'POST', skipRefresh: true }),
  me: () => request<User>('/auth/me'),
  updateMe: (body: { name?: string; avatarUrl?: string }) =>
    request<User>('/auth/me', { method: 'PATCH', body }),
};

// ── Dashboard ───────────────────────────────────────────────────
export const dashboardApi = {
  get: () => request<DashboardData>('/dashboard'),
  search: (q: string) => request<SearchResult[]>(`/search?q=${encodeURIComponent(q)}&limit=6`),
};

// ── Tasks ───────────────────────────────────────────────────────
export interface TaskFilters {
  status?: string;
  priority?: string;
  categoryId?: string;
  search?: string;
  from?: string;
  to?: string;
  overdue?: string;
  sort?: string;
  order?: string;
}

export const tasksApi = {
  list: (filters: TaskFilters = {}) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) {
      if (value) params.set(key, value);
    }
    const query = params.toString();
    return request<Task[]>(`/tasks${query ? `?${query}` : ''}`);
  },
  calendar: (from: string, to: string) => request<Task[]>(`/tasks/calendar?from=${from}&to=${to}`),
  create: (body: unknown) => request<Task>('/tasks', { method: 'POST', body }),
  update: (id: string, body: unknown) => request<Task>(`/tasks/${id}`, { method: 'PATCH', body }),
  move: (id: string, scheduledDate: string | null, position?: number) =>
    request<Task>(`/tasks/${id}/move`, { method: 'PATCH', body: { scheduledDate, position } }),
  remove: (id: string) => request<void>(`/tasks/${id}`, { method: 'DELETE' }),
  toggleSubtask: (taskId: string, subtaskId: string, isDone: boolean) =>
    request<Task>(`/tasks/${taskId}/subtasks/${subtaskId}`, { method: 'PATCH', body: { isDone } }),
  categories: () => request<Category[]>('/tasks/categories'),
  createCategory: (body: { name: string; color: string }) =>
    request<Category>('/tasks/categories', { method: 'POST', body }),
  removeCategory: (id: string) => request<void>(`/tasks/categories/${id}`, { method: 'DELETE' }),
};

// ── Diary ───────────────────────────────────────────────────────
export const diaryApi = {
  list: (params: { from?: string; to?: string; search?: string; limit?: number } = {}) => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined) query.set(key, String(value));
    }
    return request<DiaryEntry[]>(`/diary?${query.toString()}`);
  },
  byDate: (date: string) => request<DiaryEntry | null>(`/diary/${date}`),
  save: (body: unknown) => request<DiaryEntry>('/diary', { method: 'PUT', body }),
  remove: (id: string) => request<void>(`/diary/${id}`, { method: 'DELETE' }),
  streak: () => request<{ streakDays: number }>('/diary/streak'),
};

// ── Study ───────────────────────────────────────────────────────
export const studyApi = {
  subjects: () => request<Subject[]>('/study/subjects'),
  subject: (id: string) => request<SubjectTree>(`/study/subjects/${id}`),
  createSubject: (body: unknown) => request<Subject>('/study/subjects', { method: 'POST', body }),
  updateSubject: (id: string, body: unknown) =>
    request<Subject>(`/study/subjects/${id}`, { method: 'PATCH', body }),
  removeSubject: (id: string) => request<void>(`/study/subjects/${id}`, { method: 'DELETE' }),
  createTopic: (body: { subjectId: string; title: string }) =>
    request<{ id: string; title: string }>('/study/topics', { method: 'POST', body }),
  removeTopic: (id: string) => request<void>(`/study/topics/${id}`, { method: 'DELETE' }),
  notes: (topicId?: string) =>
    request<NoteSummary[]>(`/study/notes${topicId ? `?topicId=${topicId}` : ''}`),
  note: (id: string) => request<Note>(`/study/notes/${id}`),
  createNote: (body: unknown) => request<Note>('/study/notes', { method: 'POST', body }),
  updateNote: (id: string, body: unknown) => request<Note>(`/study/notes/${id}`, { method: 'PATCH', body }),
  removeNote: (id: string) => request<void>(`/study/notes/${id}`, { method: 'DELETE' }),
  uploadAttachment: (noteId: string, file: File) =>
    uploadFile<{ id: string; filename: string; hasText: boolean }>(`/study/notes/${noteId}/attachments`, file),
  removeAttachment: (id: string) => request<void>(`/study/attachments/${id}`, { method: 'DELETE' }),
};

// ── Quizzes & flashcards ────────────────────────────────────────
export const quizApi = {
  get: (id: string) => request<Quiz>(`/quizzes/${id}`),
  submit: (id: string, answers: number[]) =>
    request<QuizResult>(`/quizzes/${id}/submit`, { method: 'POST', body: { answers } }),
  remove: (id: string) => request<void>(`/quizzes/${id}`, { method: 'DELETE' }),
  attempts: () =>
    request<{ id: string; quizId: string; quizTitle: string; score: number; total: number; percent: number; createdAt: string }[]>(
      '/quizzes/attempts',
    ),
};

export const flashcardsApi = {
  list: (filter: 'due' | 'all' = 'all') => request<Flashcard[]>(`/flashcards?filter=${filter}`),
  stats: () => request<{ total: number; due: number; learned: number }>('/flashcards/stats'),
  create: (cards: { front: string; back: string; noteId?: string | null }[]) =>
    request<Flashcard[]>('/flashcards', { method: 'POST', body: { cards } }),
  review: (id: string, quality: number) =>
    request<{ id: string; intervalDays: number; dueDate: string }>(`/flashcards/${id}/review`, {
      method: 'POST',
      body: { quality },
    }),
  remove: (id: string) => request<void>(`/flashcards/${id}`, { method: 'DELETE' }),
};

// ── Media ───────────────────────────────────────────────────────
export const mediaApi = {
  list: (params: { type?: string; status?: string; search?: string; sort?: string; order?: string } = {}) => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value) query.set(key, value);
    }
    return request<MediaItem[]>(`/media?${query.toString()}`);
  },
  stats: () => request<MediaStats>('/media/stats'),
  create: (body: unknown) => request<MediaItem>('/media', { method: 'POST', body }),
  update: (id: string, body: unknown) => request<MediaItem>(`/media/${id}`, { method: 'PATCH', body }),
  remove: (id: string) => request<void>(`/media/${id}`, { method: 'DELETE' }),
};

// ── AI ──────────────────────────────────────────────────────────
export const aiApi = {
  breakdown: (body: { taskId?: string; title?: string; description?: string | null }) =>
    request<AiEnvelope<TaskBreakdown>>('/ai/task-breakdown', { method: 'POST', body }),
  overload: (weekStart?: string) =>
    request<AiEnvelope<OverloadAnalysis>>('/ai/overload', { method: 'POST', body: { weekStart } }),
  diarySynthesis: (body: { question: string; days?: number }) =>
    request<AiEnvelope<DiarySynthesis>>('/ai/diary-synthesis', { method: 'POST', body }),
  generateQuiz: (body: { noteId: string; questionCount: number; difficulty: string }) =>
    request<AiEnvelope<QuizPayload> & { noteId: string }>('/ai/quiz', { method: 'POST', body }),
  saveQuiz: (body: {
    noteId: string;
    title: string;
    difficulty: string;
    questions: QuizPayload['questions'];
  }) => request<{ id: string; title: string; questionCount: number }>('/ai/quiz/save', { method: 'POST', body }),
  digestNote: (noteId: string) =>
    request<AiEnvelope<NoteDigest>>('/ai/note-digest', { method: 'POST', body: { noteId } }),
  applyDigest: (body: { noteId: string; tldr: string; keywords: { term: string; definition: string }[] }) =>
    request<{ id: string; tldr: string }>('/ai/note-digest/apply', { method: 'POST', body }),
  saveFlashcards: (body: { noteId: string; cards: { front: string; back: string }[] }) =>
    request<Flashcard[]>('/ai/flashcards/save', { method: 'POST', body }),
  recommendMedia: (body: { mood: string; availableMinutes: number; tone: string; limit?: number }) =>
    request<AiEnvelope<MediaRecommendation>>('/ai/media-recommend', { method: 'POST', body }),
  semanticSearch: (q: string) =>
    request<{ hits: SemanticHit[]; provider: string }>(`/ai/semantic-search?q=${encodeURIComponent(q)}&limit=10`),
  noteLinks: (noteId: string) =>
    request<AiEnvelope<NoteLinks>>('/ai/note-links', { method: 'POST', body: { noteId } }),
  reindex: () => request<{ updated: number }>('/ai/reindex', { method: 'POST' }),
  insights: () => request<{ id: string; kind: string; title: string; content: string; createdAt: string }[]>('/ai/insights'),
  saveInsight: (body: { kind: string; title: string; content: unknown }) =>
    request<{ id: string }>('/ai/insights', { method: 'POST', body }),
};