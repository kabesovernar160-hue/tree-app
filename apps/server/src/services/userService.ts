import type { User } from '@prisma/client';
import { prisma } from '../db';
import type { TelegramUser } from '../auth/initData';

/** Находит или создаёт пользователя по Telegram ID; обновляет имя и аватар из initData */
export function upsertUser(tg: TelegramUser): Promise<User> {
  const data = { firstName: tg.first_name ?? null, photoUrl: tg.photo_url ?? null };
  return prisma.user.upsert({
    where: { telegramId: BigInt(tg.id) },
    update: data,
    create: { telegramId: BigInt(tg.id), ...data },
  });
}
