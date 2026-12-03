import { prisma } from '../lib/prisma.js';
import { addDays, dayRange, startOfWeekUtc, toDayString, todayUtc } from '../lib/date.js';
import { analyzeWeekLoad, DEFAULT_DAILY_CAPACITY, type LoadTask } from './overload.js';
import { diaryStreak } from './diary.service.js';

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

const WEEKDAY_LABELS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];

export async function buildDashboard(userId: string): Promise<DashboardData> {
  const today = todayUtc();
  const weekStart = startOfWeekUtc(today);
  const weekEnd = addDays(weekStart, 7);
  const todayRange = dayRange(today);

  const [allTasks, diaryEntries, streakDays, dueFlashcards, mediaInProgress] = await Promise.all([
    prisma.task.findMany({
      where: { userId },
      include: { category: { select: { name: true, color: true } } },
      orderBy: [{ dueDate: 'asc' }, { position: 'asc' }],
    }),
    prisma.diaryEntry.findMany({
      where: { userId },
      orderBy: { date: 'desc' },
      take: 7,
    }),
    diaryStreak(userId),
    prisma.flashcard.count({ where: { userId, dueDate: { lte: new Date() } } }),
    prisma.mediaItem.findMany({
      where: { userId, status: 'IN_PROGRESS' },
      take: 4,
      select: { id: true, title: true, type: true, rating: true },
    }),
  ]);

  const todayTasks = allTasks.filter((task) => {
    const anchor = task.scheduledDate ?? task.dueDate;
    return anchor ? toDayString(anchor) === toDayString(today) : false;
  });

  const overdue = allTasks.filter(
    (task) => task.status !== 'DONE' && task.dueDate && task.dueDate < todayRange.gte,
  );

  const loadTasks: LoadTask[] = allTasks.map((task) => ({
    id: task.id,
    title: task.title,
    priority: task.priority as LoadTask['priority'],
    dueDate: task.dueDate,
    scheduledDate: task.scheduledDate,
    estimateMinutes: task.estimateMinutes,
    status: task.status,
  }));

  const report = analyzeWeekLoad(loadTasks, weekStart, DEFAULT_DAILY_CAPACITY);

  const weekLoad = report.days.map((day, index) => {
    const dayTasks = allTasks.filter((task) => {
      const anchor = task.scheduledDate ?? task.dueDate;
      return anchor ? toDayString(anchor) === day.date : false;
    });

    return {
      date: day.date,
      label: WEEKDAY_LABELS[index],
      plannedMinutes: day.minutes,
      completedMinutes: dayTasks
        .filter((task) => task.status === 'DONE')
        .reduce((sum, task) => sum + (task.actualMinutes ?? task.estimateMinutes ?? 0), 0),
      capacityMinutes: day.capacityMinutes,
    };
  });

  const statusBreakdown = ['PLANNED', 'IN_PROGRESS', 'DONE'].map((status) => ({
    status,
    count: allTasks.filter((task) => task.status === status).length,
  }));

  const priorityBreakdown = ['HIGH', 'MEDIUM', 'LOW'].map((priority) => ({
    priority,
    count: allTasks.filter((task) => task.priority === priority && task.status !== 'DONE').length,
  }));

  const upcoming = allTasks
    .filter((task) => task.status !== 'DONE')
    .sort((a, b) => {
      const aTime = a.dueDate?.getTime() ?? Number.MAX_SAFE_INTEGER;
      const bTime = b.dueDate?.getTime() ?? Number.MAX_SAFE_INTEGER;
      return aTime - bTime;
    })
    .slice(0, 6)
    .map((task) => ({
      id: task.id,
      title: task.title,
      dueDate: task.dueDate ? toDayString(task.dueDate) : null,
      priority: task.priority,
      status: task.status,
      categoryName: task.category?.name ?? null,
      categoryColor: task.category?.color ?? null,
      progress: task.progress,
    }));

  const activity = Array.from({ length: 14 }, (_, index) => {
    const date = addDays(today, index - 13);
    const key = toDayString(date);
    return {
      date: key,
      completed: allTasks.filter(
        (task) => task.completedAt && toDayString(task.completedAt) === key,
      ).length,
      diary: diaryEntries.some((entry) => toDayString(entry.date) === key),
    };
  });

  return {
    kpi: {
      todayTasks: todayTasks.length,
      todayDone: todayTasks.filter((task) => task.status === 'DONE').length,
      overdue: overdue.length,
      weekLoadPercent: report.loadPercent,
      streakDays,
      dueFlashcards,
      focusMinutesToday: todayTasks
        .filter((task) => task.status === 'DONE')
        .reduce((sum, task) => sum + (task.actualMinutes ?? task.estimateMinutes ?? 0), 0),
    },
    weekLoad,
    statusBreakdown,
    priorityBreakdown,
    upcoming,
    recentDiary: diaryEntries.slice(0, 4).map((entry) => ({
      date: toDayString(entry.date),
      mood: entry.mood,
      energy: entry.energy,
      excerpt: entry.content.slice(0, 140),
    })),
    mediaInProgress,
    activity,
  };
}

/** Глобальний пошук по всіх сутностях користувача. */
export async function globalSearch(userId: string, query: string, limit: number) {
  const [tasks, notes, diary, media] = await Promise.all([
    prisma.task.findMany({
      where: { userId, title: { contains: query } },
      take: limit,
      select: { id: true, title: true, status: true },
    }),
    prisma.note.findMany({
      where: { topic: { subject: { userId } }, OR: [{ title: { contains: query } }, { contentMd: { contains: query } }] },
      take: limit,
      select: { id: true, title: true, topic: { select: { subject: { select: { title: true } } } } },
    }),
    prisma.diaryEntry.findMany({
      where: { userId, content: { contains: query } },
      take: limit,
      select: { id: true, date: true, content: true },
    }),
    prisma.mediaItem.findMany({
      where: { userId, title: { contains: query } },
      take: limit,
      select: { id: true, title: true, type: true },
    }),
  ]);

  return [
    ...tasks.map((task) => ({
      kind: 'task' as const,
      id: task.id,
      title: task.title,
      subtitle: task.status,
      href: `/tasks?task=${task.id}`,
    })),
    ...notes.map((note) => ({
      kind: 'note' as const,
      id: note.id,
      title: note.title,
      subtitle: note.topic.subject.title,
      href: `/study/notes/${note.id}`,
    })),
    ...diary.map((entry) => ({
      kind: 'diary' as const,
      id: entry.id,
      title: toDayString(entry.date),
      subtitle: entry.content.slice(0, 80),
      href: `/diary?date=${toDayString(entry.date)}`,
    })),
    ...media.map((item) => ({
      kind: 'media' as const,
      id: item.id,
      title: item.title,
      subtitle: item.type,
      href: `/media?item=${item.id}`,
    })),
  ].slice(0, limit * 2);
}