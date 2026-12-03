import type { FastifyInstance } from 'fastify';
import type { ParkDto } from '@tree/shared';
import { gameConfig } from '../config';
import { upsertUser } from '../services/userService';
import { settleIncome } from '../economy';
import {
  fertilizeTree, getTree, listTrees, plantTree, premiumAvailable, premiumSeedPricesFor, seedPricesFor, toDto, validatePlant, waterTree,
} from '../services/treeService';

export async function treeRoutes(app: FastifyInstance) {
  app.get('/api/park', async (req): Promise<ParkDto> => {
    const user = await upsertUser(req.tgUser);
    const now = new Date();
    await settleIncome(user.id, now);
    const trees = await listTrees(user.id);
    return {
      maxSlots: gameConfig.maxSlots,
      trees: trees.map((t) => toDto(t, now)),
      seedPrices: seedPricesFor(trees.length),
      premiumSeedPrices: premiumSeedPricesFor(),
      premiumAvailable: premiumAvailable(),
      serverTime: now.toISOString(),
    };
  });

  app.get<{ Params: { id: string } }>('/api/trees/:id', async (req) => {
    const user = await upsertUser(req.tgUser);
    return toDto(await getTree(user.id, Number(req.params.id)), new Date());
  });

  app.post('/api/trees', async (req, reply) => {
    const body = validatePlant(req.body);
    const user = await upsertUser(req.tgUser);
    const tree = await plantTree(user.id, body);
    return reply.code(201).send(toDto(tree, new Date()));
  });

  app.post<{ Params: { id: string } }>('/api/trees/:id/water', async (req) => {
    const user = await upsertUser(req.tgUser);
    return waterTree(user.id, Number(req.params.id), new Date());
  });

  app.post<{ Params: { id: string } }>('/api/trees/:id/fertilize', async (req) => {
    const user = await upsertUser(req.tgUser);
    return fertilizeTree(user.id, Number(req.params.id), new Date());
  });
}
