import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';
import { HttpError } from '../lib/http-error.js';
import { createRefreshToken, hashToken, signAccessToken } from '../lib/jwt.js';
import type { LoginInput, RegisterInput } from '../schemas/auth.js';

const DEFAULT_CATEGORIES = [
  { name: 'Навчання', color: '#7C5CFC' },
  { name: 'Особисте', color: '#22C55E' },
  { name: 'Відпочинок', color: '#F59E0B' },
];

export interface AuthResult {
  user: { id: string; email: string; name: string; avatarUrl: string | null };
  accessToken: string;
  refreshToken: string;
}

export async function register(input: RegisterInput): Promise<AuthResult> {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw HttpError.conflict('Користувач з такою поштою вже існує');

  const passwordHash = await bcrypt.hash(input.password, 10);

  const user = await prisma.user.create({
    data: {
      email: input.email,
      name: input.name,
      passwordHash,
      categories: { create: DEFAULT_CATEGORIES },
    },
  });

  return issueTokens(user);
}

export async function login(input: LoginInput): Promise<AuthResult> {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user) throw HttpError.unauthorized('Невірна пошта або пароль');

  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) throw HttpError.unauthorized('Невірна пошта або пароль');

  return issueTokens(user);
}

async function issueTokens(user: {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
}): Promise<AuthResult> {
  const accessToken = signAccessToken({ sub: user.id, email: user.email });
  const refresh = createRefreshToken();

  await prisma.refreshToken.create({
    data: { userId: user.id, tokenHash: refresh.hash, expiresAt: refresh.expiresAt },
  });

  return {
    user: { id: user.id, email: user.email, name: user.name, avatarUrl: user.avatarUrl },
    accessToken,
    refreshToken: refresh.token,
  };
}

/** Ротація refresh-токена: старий відкликається, видається новий. */
export async function refreshSession(rawToken: string): Promise<AuthResult> {
  const tokenHash = hashToken(rawToken);
  const stored = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!stored || stored.revokedAt || stored.expiresAt.getTime() < Date.now()) {
    throw HttpError.unauthorized('Сесія завершилася, увійдіть знову');
  }

  await prisma.refreshToken.update({
    where: { id: stored.id },
    data: { revokedAt: new Date() },
  });

  return issueTokens(stored.user);
}

export async function logout(rawToken: string | undefined): Promise<void> {
  if (!rawToken) return;
  await prisma.refreshToken
    .updateMany({ where: { tokenHash: hashToken(rawToken) }, data: { revokedAt: new Date() } })
    .catch(() => undefined);
}

export async function getProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true, avatarUrl: true, createdAt: true },
  });
  if (!user) throw HttpError.notFound('Користувача не знайдено');
  return user;
}

export async function updateProfile(
  userId: string,
  input: { name?: string; avatarUrl?: string },
) {
  return prisma.user.update({
    where: { id: userId },
    data: {
      ...(input.name ? { name: input.name } : {}),
      ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl || null } : {}),
    },
    select: { id: true, email: true, name: true, avatarUrl: true, createdAt: true },
  });
}