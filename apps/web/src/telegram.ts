/**
 * Обёртка над Telegram WebApp: инициализация, тема, safe area, haptics, BackButton.
 * Все вызовы безопасны вне Telegram (в обычном браузере просто ничего не делают).
 */
import WebApp from '@twa-dev/sdk';

interface Insets { top: number; bottom: number; left: number; right: number }

/** Поля новых версий Bot API, которых нет в типах @twa-dev/sdk */
type TgExtra = {
  safeAreaInset?: Insets;
  contentSafeAreaInset?: Insets;
  disableVerticalSwipes?: () => void;
  isVersionAtLeast?: (v: string) => boolean;
  onEvent: (e: string, cb: () => void) => void;
};

const tg = WebApp as unknown as typeof WebApp & TgExtra;
export const inTelegram = Boolean(WebApp.initData);

export type ColorScheme = 'light' | 'dark';

const BG: Record<ColorScheme, `#${string}`> = { light: '#FFF6E5', dark: '#1C2230' };

function applyTheme() {
  const scheme: ColorScheme = inTelegram ? (WebApp.colorScheme ?? 'light') : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  const forced = new URLSearchParams(location.search).get('theme');
  const final = forced === 'dark' || forced === 'light' ? forced : scheme;
  document.documentElement.dataset.theme = final;
  try {
    WebApp.setHeaderColor(BG[final]);
    WebApp.setBackgroundColor(BG[final]);
  } catch { /* старые клиенты */ }
}

function applySafeArea() {
  const s = tg.safeAreaInset ?? { top: 0, bottom: 0, left: 0, right: 0 };
  const c = tg.contentSafeAreaInset ?? { top: 0, bottom: 0, left: 0, right: 0 };
  const root = document.documentElement.style;
  root.setProperty('--tg-safe-top', `${(s.top ?? 0) + (c.top ?? 0)}px`);
  root.setProperty('--tg-safe-bottom', `${(s.bottom ?? 0) + (c.bottom ?? 0)}px`);
}

export function initTelegram() {
  try {
    WebApp.ready();
    WebApp.expand();
    if (tg.isVersionAtLeast?.('7.7')) tg.disableVerticalSwipes?.();
  } catch { /* вне Telegram */ }
  applyTheme();
  applySafeArea();
  try {
    tg.onEvent('themeChanged', applyTheme);
    tg.onEvent('safeAreaChanged', applySafeArea);
    tg.onEvent('contentSafeAreaChanged', applySafeArea);
  } catch { /* вне Telegram */ }
}

export const haptic = {
  tap: () => { try { WebApp.HapticFeedback.impactOccurred('light'); } catch { /* noop */ } },
  medium: () => { try { WebApp.HapticFeedback.impactOccurred('medium'); } catch { /* noop */ } },
  success: () => { try { WebApp.HapticFeedback.notificationOccurred('success'); } catch { /* noop */ } },
  error: () => { try { WebApp.HapticFeedback.notificationOccurred('error'); } catch { /* noop */ } },
  select: () => { try { WebApp.HapticFeedback.selectionChanged(); } catch { /* noop */ } },
};

/** Показывает системную кнопку «Назад» Telegram, пока смонтирован экран */
export function showBackButton(onBack: () => void): () => void {
  if (!inTelegram) return () => {};
  WebApp.BackButton.onClick(onBack);
  WebApp.BackButton.show();
  return () => {
    WebApp.BackButton.offClick(onBack);
    WebApp.BackButton.hide();
  };
}

export function tgUser() {
  return WebApp.initDataUnsafe?.user;
}
