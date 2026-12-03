import { beforeAll, describe, expect, it } from 'vitest';
import { setupTestEnv } from '../../server/src/test/helpers';

beforeAll(() => {
  setupTestEnv();
});

describe('sendReminders', () => {
  it('sends one message per user listing thirsty trees, only once', async () => {
    const { prisma } = await import('@tree/server');
    const { sendReminders } = await import('./reminders');
    const old = new Date(Date.now() - 30 * 3_600_000);
    await prisma.user.create({
      data: {
        telegramId: 555n,
        trees: {
          create: [
            { species: 'sakura', name: 'Айя', slotIndex: 0, lastWateredAt: old },
            { species: 'oak', name: 'Бук', slotIndex: 1, lastWateredAt: old },
            { species: 'apple', name: 'Свежая', slotIndex: 2, lastWateredAt: new Date() },
          ],
        },
      },
    });
    const sent: { chat: string; text: string }[] = [];
    const bot = { api: { sendMessage: async (chat: string, text: string) => void sent.push({ chat, text }) } };
    await sendReminders(bot as never, () => ({}) as never);
    await sendReminders(bot as never, () => ({}) as never);
    expect(sent).toHaveLength(1);
    expect(sent[0].chat).toBe('555');
    expect(sent[0].text).toContain('🌸 Сакура Айя');
    expect(sent[0].text).toContain('🌳 Дуб Бук');
    expect(sent[0].text).not.toContain('Свежая');
  });
});
