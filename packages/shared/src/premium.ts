/**
 * Премиум-валюта — кристаллы 💎. ЗАГЛУШКА.
 * Сейчас: у редких видов есть цена в кристаллах (config.ts → premiumSeedPrices), но кристаллов
 * ни у кого нет и купить их нельзя — сервер отвечает 403 premium_locked (кроме беты с DEV_TOOLS=true).
 * Дальше (этап 6 ROADMAP): баланс кристаллов у пользователя, покупка за Telegram Stars через бота,
 * списание при посадке редкого дерева. Включить — PREMIUM_ENABLED и реализовать списание в plantTree.
 */
export const PREMIUM_ENABLED = false;

export const PREMIUM_CURRENCY = { id: 'gems', title: 'Кристаллы', emoji: '💎' } as const;
