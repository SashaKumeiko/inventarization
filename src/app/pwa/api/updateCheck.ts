/** Як часто щонайбільше перевіряти нову версію, коли користувач повертається до застосунку. */
export const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;

interface UpdateCheckInput {
  /** Сторінка стала видимою (`document.visibilityState === "visible"`). */
  visible: boolean;
  online: boolean;
  /** Час останньої перевірки (мс), зокрема під час запуску. */
  lastCheckAt: number;
  now: number;
}

/**
 * Чи перевіряти нову версію зараз. Встановлений застосунок днями живе у фоні без перезапуску,
 * а браузер шукає нову версію лише під час запуску. Тому перевіряємо, коли застосунок знову
 * на екрані, не частіше ніж раз на годину; без мережі не перевіряємо, щоб не витратити спробу.
 */
export function shouldCheckForUpdate({
  visible,
  online,
  lastCheckAt,
  now,
}: UpdateCheckInput): boolean {
  return visible && online && now - lastCheckAt >= UPDATE_CHECK_INTERVAL_MS;
}
