import type { FastifyInstance } from 'fastify';
import type { MeDto, RewardResultDto } from '@tree/shared';
import { buildMe, buy, claimDaily, claimQuest, validateBuy } from '../services/playerService';
import { upsertUser } from '../services/userService';

export async function meRoutes(app: FastifyInstance) {
  app.get('/api/me', async (req): Promise<MeDto> => {
    const user = await upsertUser(req.tgUser);
    return buildMe(user.id);
  });

  /** Ежедневный подарок */
  app.post('/api/daily', async (req): Promise<RewardResultDto> => {
    const user = await upsertUser(req.tgUser);
    return claimDaily(user.id);
  });

  /** Покупка в магазине: { item } */
  app.post('/api/shop/buy', async (req): Promise<RewardResultDto> => {
    const body = validateBuy(req.body);
    const user = await upsertUser(req.tgUser);
    return buy(user.id, body);
  });

  /** Награда за выполненное задание дня */
  app.post<{ Params: { id: string } }>('/api/quests/:id/claim', async (req): Promise<RewardResultDto> => {
    const user = await upsertUser(req.tgUser);
    return claimQuest(user.id, req.params.id);
  });
}
