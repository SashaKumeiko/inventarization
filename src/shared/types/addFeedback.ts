/** Підтвердження додавання: кожне — з назвою доданої позиції. */
export interface AddFeedbackTexts {
  addSucceeded: (name: string) => string;
  addSyncing: (name: string) => string;
  addQueued: (name: string) => string;
}

/** Форма швидкого додавання: готовий для компонента знімок. */
export interface AddFeedbackView {
  /** Чекаємо сервера: кнопка «Додати» з лоадером. */
  adding: boolean;
  /** Підтвердження під формою: збережено, синхронізується чи збережеться офлайн. */
  success: string | null;
}
