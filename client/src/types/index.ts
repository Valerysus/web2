export type TaskStatus = 'PLANNED' | 'IN_PROGRESS' | 'DONE';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';
export type MediaType = 'MOVIE' | 'BOOK' | 'GAME' | 'VIDEO';
export type MediaStatus = 'PLANNED' | 'IN_PROGRESS' | 'DONE';
export type MediaFormat = 'PASSIVE' | 'ACTIVE';

export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  createdAt?: string;
}

export interface Category {
  id: string;
  name: string;
  color: string;
  _count?: { tasks: number };
}

export interface Subtask {
  id: string;
  title: string;
  isDone: boolean;
  order: number;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  categoryId: string | null;
  category: { id: string; name: string; color: string } | null;
  dueDate: string | null;
  scheduledDate: string | null;
  estimateMinutes: number | null;
  actualMinutes: number | null;
  progress: number;
  position: number;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  subtasks: Subtask[];
}

export interface DiaryEntry {
  id: string;
  date: string;
  content: string;
  mood: number | null;
  energy: number | null;
  summary: string | null;
  tomorrowPlan: string | null;
  tags: string[];
  updatedAt: string;
}

export interface Subject {
  id: string;
  title: string;
  description: string | null;
  color: string;
  topics: { id: string; title: string; noteCount: number }[];
}

export interface SubjectTree {
  id: string;
  title: string;
  description: string | null;
  color: string;
  topics: {
    id: string;
    title: string;
    notes: { id: string; title: string; tldr: string | null; updatedAt: string }[];
  }[];
}

export interface NoteSummary {
  id: string;
  title: string;
  tldr: string | null;
  updatedAt: string;
  topic: { id: string; title: string; subject: { id: string; title: string; color: string } };
  _count: { attachments: number; quizzes: number; flashcards: number };
}

export interface Attachment {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  createdAt: string;
}

export interface Note {
  id: string;
  title: string;
  contentMd: string;
  tldr: string | null;
  keywords: { term: string; definition: string }[];
  updatedAt: string;
  topic: { id: string; title: string; subject: { id: string; title: string; color: string } };
  attachments: Attachment[];
  quizzes: { id: string; title: string; difficulty: string; createdAt: string; _count: { questions: number } }[];
  flashcards: Flashcard[];
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string | null;
  sourceSnippet: string | null;
}

export interface Quiz {
  id: string;
  noteId: string;
  title: string;
  difficulty: string;
  createdAt: string;
  questions: QuizQuestion[];
}

export interface QuizResult {
  attemptId: string;
  score: number;
  total: number;
  percent: number;
  results: {
    questionId: string;
    prompt: string;
    given: number;
    correctIndex: number;
    isCorrect: boolean;
    explanation: string | null;
    sourceSnippet: string | null;
  }[];
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  noteId: string | null;
  noteTitle?: string | null;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  dueDate: string;
  lastReviewedAt: string | null;
}

export interface MediaItem {
  id: string;
  type: MediaType;
  title: string;
  creator: string | null;
  coverUrl: string | null;
  status: MediaStatus;
  rating: number | null;
  review: string | null;
  tags: string[];
  format: MediaFormat;
  minutesEstimate: number | null;
  createdAt: string;
}

export interface MediaStats {
  total: number;
  byType: { type: string; count: number }[];
  byFormat: { format: string; count: number }[];
  averageRating: number | null;
  inProgress: number;
}

export interface DashboardData {
  kpi: {
    todayTasks: number;
    todayDone: number;
    overdue: number;
    weekLoadPercent: number;
    streakDays: number;
    dueFlashcards: number;
    focusMinutesToday: number;
  };
  weekLoad: {
    date: string;
    label: string;
    plannedMinutes: number;
    completedMinutes: number;
    capacityMinutes: number;
  }[];
  statusBreakdown: { status: string; count: number }[];
  priorityBreakdown: { priority: string; count: number }[];
  upcoming: {
    id: string;
    title: string;
    dueDate: string | null;
    priority: string;
    status: string;
    categoryName: string | null;
    categoryColor: string | null;
    progress: number;
  }[];
  recentDiary: { date: string; mood: number | null; energy: number | null; excerpt: string }[];
  mediaInProgress: { id: string; title: string; type: string; rating: number | null }[];
  activity: { date: string; completed: number; diary: boolean }[];
}

export interface SearchResult {
  kind: 'task' | 'note' | 'diary' | 'media';
  id: string;
  title: string;
  subtitle: string;
  href: string;
}

export type AiSource = 'model' | 'cache' | 'fallback';

export interface AiEnvelope<T> {
  data: T;
  source: AiSource;
  warning?: string;
}

export interface TaskBreakdown {
  estimateMinutes: number;
  complexity: 'LOW' | 'MEDIUM' | 'HIGH';
  steps: { title: string; minutes: number; rationale: string }[];
  risks: string[];
}

export interface OverloadAnalysis {
  overloaded: boolean;
  loadPercent: number;
  conflicts: { taskIds: string[]; reason: string }[];
  suggestions: {
    taskId: string;
    action: 'RESCHEDULE' | 'SPLIT' | 'DROP' | 'KEEP';
    toDate: string | null;
    reason: string;
  }[];
  summary: string;
}

export interface DiarySynthesis {
  summary: string;
  patterns: string[];
  fatigueFactors: string[];
  habitProgress: string[];
  recommendations: string[];
}

export interface QuizPayload {
  title: string;
  questions: {
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
    sourceSnippet: string;
  }[];
}

export interface NoteDigest {
  tldr: string;
  keywords: { term: string; definition: string }[];
  flashcards: { front: string; back: string }[];
}

export interface MediaRecommendation {
  tasteProfile: string[];
  picks: {
    mediaItemId: string | null;
    title: string;
    type: MediaType;
    reason: string;
    criteria: string[];
  }[];
  balanceNote: string;
}

export interface NoteLinks {
  links: { noteId: string; title: string; relation: string; reason: string }[];
}

export interface SemanticHit {
  noteId: string;
  title: string;
  subject: string;
  score: number;
  snippet: string;
}