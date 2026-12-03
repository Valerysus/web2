import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { HttpError } from '../lib/http-error.js';
import { parseJson, stringifyJson } from '../lib/json.js';
import type { NoteInput, SubjectInput } from '../schemas/study.js';

export async function listSubjects(userId: string) {
  const subjects = await prisma.subject.findMany({
    where: { userId },
    orderBy: [{ order: 'asc' }, { title: 'asc' }],
    include: {
      topics: {
        orderBy: { order: 'asc' },
        include: { _count: { select: { notes: true } } },
      },
    },
  });

  return subjects.map((subject) => ({
    id: subject.id,
    title: subject.title,
    description: subject.description,
    color: subject.color,
    topics: subject.topics.map((topic) => ({
      id: topic.id,
      title: topic.title,
      noteCount: topic._count.notes,
    })),
  }));
}

export async function createSubject(userId: string, input: SubjectInput) {
  const count = await prisma.subject.count({ where: { userId } });
  return prisma.subject.create({
    data: {
      userId,
      title: input.title,
      description: input.description ?? null,
      color: input.color,
      order: count,
    },
  });
}

export async function updateSubject(userId: string, subjectId: string, input: Partial<SubjectInput>) {
  await assertSubject(userId, subjectId);
  return prisma.subject.update({
    where: { id: subjectId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.color !== undefined ? { color: input.color } : {}),
    },
  });
}

export async function deleteSubject(userId: string, subjectId: string): Promise<void> {
  await assertSubject(userId, subjectId);
  await prisma.subject.delete({ where: { id: subjectId } });
}

export async function createTopic(userId: string, input: { subjectId: string; title: string }) {
  await assertSubject(userId, input.subjectId);
  const count = await prisma.topic.count({ where: { subjectId: input.subjectId } });
  return prisma.topic.create({
    data: { subjectId: input.subjectId, title: input.title, order: count },
  });
}

export async function deleteTopic(userId: string, topicId: string): Promise<void> {
  const topic = await prisma.topic.findFirst({
    where: { id: topicId, subject: { userId } },
  });
  if (!topic) throw HttpError.notFound('Тему не знайдено');
  await prisma.topic.delete({ where: { id: topicId } });
}

export async function getSubjectTree(userId: string, subjectId: string) {
  const subject = await prisma.subject.findFirst({
    where: { id: subjectId, userId },
    include: {
      topics: {
        orderBy: { order: 'asc' },
        include: {
          notes: {
            orderBy: { updatedAt: 'desc' },
            select: { id: true, title: true, tldr: true, updatedAt: true },
          },
        },
      },
    },
  });

  if (!subject) throw HttpError.notFound('Дисципліну не знайдено');
  return subject;
}

export async function listNotes(userId: string, topicId?: string) {
  const where: Prisma.NoteWhereInput = topicId
    ? { topicId, topic: { subject: { userId } } }
    : { topic: { subject: { userId } } };

  return prisma.note.findMany({
    where,
    orderBy: { updatedAt: 'desc' },
    select: {
      id: true,
      title: true,
      tldr: true,
      updatedAt: true,
      topic: { select: { id: true, title: true, subject: { select: { id: true, title: true, color: true } } } },
      _count: { select: { attachments: true, quizzes: true, flashcards: true } },
    },
  });
}

export async function getNote(userId: string, noteId: string) {
  const note = await prisma.note.findFirst({
    where: { id: noteId, topic: { subject: { userId } } },
    include: {
      topic: { include: { subject: true } },
      attachments: { orderBy: { createdAt: 'desc' } },
      quizzes: {
        orderBy: { createdAt: 'desc' },
        select: { id: true, title: true, difficulty: true, createdAt: true, _count: { select: { questions: true } } },
      },
      flashcards: { orderBy: { dueDate: 'asc' } },
    },
  });

  if (!note) throw HttpError.notFound('Конспект не знайдено');

  return {
    ...note,
    keywords: parseJson<{ term: string; definition: string }[]>(note.keywords, []),
    embedding: undefined,
  };
}

export async function createNote(userId: string, input: NoteInput) {
  const topic = await prisma.topic.findFirst({
    where: { id: input.topicId, subject: { userId } },
  });
  if (!topic) throw HttpError.badRequest('Тему не знайдено');

  return prisma.note.create({
    data: { topicId: input.topicId, title: input.title, contentMd: input.contentMd },
  });
}

export async function updateNote(
  userId: string,
  noteId: string,
  input: {
    title?: string;
    contentMd?: string;
    tldr?: string | null;
    keywords?: { term: string; definition: string }[];
  },
) {
  await assertNote(userId, noteId);

  return prisma.note.update({
    where: { id: noteId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.contentMd !== undefined ? { contentMd: input.contentMd } : {}),
      ...(input.tldr !== undefined ? { tldr: input.tldr } : {}),
      ...(input.keywords !== undefined ? { keywords: stringifyJson(input.keywords) } : {}),
    },
  });
}

export async function deleteNote(userId: string, noteId: string): Promise<void> {
  await assertNote(userId, noteId);
  await prisma.note.delete({ where: { id: noteId } });
}

export async function assertNote(userId: string, noteId: string) {
  const note = await prisma.note.findFirst({
    where: { id: noteId, topic: { subject: { userId } } },
  });
  if (!note) throw HttpError.notFound('Конспект не знайдено');
  return note;
}

async function assertSubject(userId: string, subjectId: string) {
  const subject = await prisma.subject.findFirst({ where: { id: subjectId, userId } });
  if (!subject) throw HttpError.notFound('Дисципліну не знайдено');
  return subject;
}

export async function addAttachment(
  userId: string,
  noteId: string,
  file: { filename: string; mimeType: string; size: number; path: string; extractedText: string | null },
) {
  await assertNote(userId, noteId);
  return prisma.attachment.create({
    data: {
      noteId,
      filename: file.filename,
      mimeType: file.mimeType,
      size: file.size,
      storagePath: file.path,
      extractedText: file.extractedText,
    },
  });
}

export async function deleteAttachment(userId: string, attachmentId: string) {
  const attachment = await prisma.attachment.findFirst({
    where: { id: attachmentId, note: { topic: { subject: { userId } } } },
  });
  if (!attachment) throw HttpError.notFound('Файл не знайдено');
  await prisma.attachment.delete({ where: { id: attachmentId } });
  return attachment;
}