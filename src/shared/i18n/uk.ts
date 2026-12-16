// Цей файл імпортує vite.config.ts (tsconfig.node.json), тож він не імпортує інших файлів застосунку.
export const uk = {
  app: {
    title: "Домашні запаси",
    /** Підпис під іконкою на екрані телефона (маніфест, iOS). */
    shortTitle: "Запаси",
    description: "Спільний облік домашніх запасів і список покупок.",
  },
  update: {
    available: "Доступна нова версія",
    action: "Оновити",
    updating: "Оновлюємо…",
    dismiss: "Пізніше",
  },
  nav: {
    ariaLabel: "Основні розділи",
    settings: "Налаштування",
  },
  auth: {
    loginDocumentTitle: "Вхід · Домашні запаси",
    loginMessage: "Увійдіть, щоб вести облік запасів разом.",
  },
  settings: {
    title: "Налаштування",
    documentTitle: "Налаштування · Домашні запаси",
    empty: "Тут з'являться налаштування домогосподарства.",
    signOut: "Вийти",
    signOutQuestion: "Вийти з акаунта?",
    signOutConfirm: "Так, вийти",
    signOutCancel: "Скасувати",
    signOutFailed: "Не вдалося вийти. Спробуйте ще раз.",
  },
  error: {
    title: "Щось пішло не так",
    message: "Не вдалося показати цей екран. Спробуйте ще раз або поверніться на головну.",
    retry: "Спробувати ще раз",
    home: "На головну",
  },
} as const;
