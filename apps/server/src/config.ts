import { DEFAULT_CONFIG, type GameConfig } from '@tree/shared';

function num(name: string, fallback: number): number {
  const v = process.env[name];
  const n = v ? Number(v) : NaN;
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export const gameConfig: GameConfig = {
  ...DEFAULT_CONFIG,
  waterCooldownHours: num('WATER_COOLDOWN_HOURS', DEFAULT_CONFIG.waterCooldownHours),
};

export const env = {
  botToken: process.env.BOT_TOKEN ?? '',
  port: num('PORT', 3000),
  devAuthBypass: process.env.NODE_ENV === 'development' && process.env.DEV_AUTH_BYPASS === 'true',
  reminderAfterHours: num('REMINDER_AFTER_HOURS', 24),
  /** Панель разработчика (бета-тест): POST /api/dev. В проде выключить! */
  devTools: process.env.DEV_TOOLS === 'true',
};
