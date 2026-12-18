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
    dismiss: "Пізніше",
  },
  /** Позначка в шапці, поки немає мережі. */
  connectivity: {
    offline: "Офлайн — зміни збережуться",
  },
  nav: {
    ariaLabel: "Основні розділи",
    shopping: "Покупки",
    shoppingCount: (count: number): string => `Покупки, позицій: ${count}`,
    chemicals: "Хімія",
    pharmacy: "Аптечка",
    groceries: "Продукти",
    settings: "Налаштування",
  },
  auth: {
    loginDocumentTitle: "Вхід · Домашні запаси",
    loginMessage: "Увійдіть, щоб вести облік запасів разом.",
    signInWithGoogle: "Увійти через Google",
    /** Тексти помилок входу за доменним кодом `SignInError`. */
    signInErrors: {
      network: "Немає з'єднання з інтернетом. Перевірте мережу й спробуйте ще раз.",
      storageUnavailable:
        "Браузер не дає зберегти вхід. Вимкніть приватний режим або відкрийте застосунок у звичайному вікні.",
      configuration: "Вхід через Google для цієї адреси не налаштовано.",
      unknown: "Не вдалося увійти. Спробуйте ще раз.",
    },
  },
  household: {
    onboardingDocumentTitle: "Створення домогосподарства · Домашні запаси",
    onboardingTitle: "Створіть домогосподарство",
    onboardingMessage: "Як до вас звертатися та як називається ваш дім?",
    displayNameLabel: "Як вас звати?",
    householdNameLabel: "Назва домогосподарства",
    create: "Створити",
    join: "У мене є код запрошення",
    displayNameRequired: "Введіть коротке ім’я.",
    displayNameTooLong: "Ім’я має містити не більше 40 символів.",
    householdNameRequired: "Введіть назву домогосподарства.",
    householdNameTooLong: "Назва має містити не більше 60 символів.",
    joinDocumentTitle: "Приєднання · Домашні запаси",
    joinTitle: "Приєднання за кодом",
    inviteCodeLabel: "Код запрошення",
    joinSuccess: "Ви приєдналися до домогосподарства.",
    inviteNotFound: "Код не знайдено",
    joinAction: "Приєднатися",
    backToOnboarding: "Назад до створення домогосподарства",
    noConnection: "Немає з'єднання. Перевірте мережу й спробуйте ще раз.",
    createFailed: "Не вдалося створити домогосподарство. Спробуйте ще раз.",
    joinFailed: "Не вдалося приєднатися. Спробуйте ще раз.",
    inviteSectionTitle: "Домогосподарство",
    inviteHint: "Передайте код другій людині: вона введе його на екрані приєднання.",
    share: "Поділитися",
    inviteCopied: "Скопійовано",
    shareFailed: "Не вдалося поділитися. Перепишіть код вручну.",
    invitation: (householdName: string, code: string): string =>
      `Приєднуйтеся до домогосподарства «${householdName}» у застосунку «Домашні запаси». Код запрошення: ${code}. Відкрити застосунок: https://inventarization-d70af.firebaseapp.com`,
  },
  /** Екрани захисту маршрутів, коли дані домогосподарства не завантажилися. */
  access: {
    offlineTitle: "Немає з'єднання",
    offlineMessage:
      "Дані домогосподарства ще не збережені на цьому пристрої. Підключіться до інтернету й спробуйте ще раз.",
    loadFailedTitle: "Не вдалося завантажити дані",
    loadFailedMessage:
      "Дані домогосподарства не завантажилися. Спробуйте ще раз або вийдіть з акаунта.",
    retry: "Спробувати ще",
    signOut: "Вийти",
  },
  /** Назви статусів позиції (REQ-DATA-07). */
  statuses: {
    ok: "Є",
    low: "Мало",
    urgent: "Немає",
  },
  /** Таблиця позицій і панель її налаштувань (`shared/ui`): спільні для модулів. */
  itemTable: {
    nameLabel: "Назва",
    statusLabel: "Статус",
    categoryLabel: "Категорія",
    settingsOpen: "Налаштувати таблицю",
    settingsTitle: "Вигляд таблиці",
    settingsColumns: "Стовпці",
    settingsDone: "Готово",
  },
  chemicals: {
    title: "Побутова хімія",
    documentTitle: "Побутова хімія · Домашні запаси",
    namePlaceholder: "Нова позиція",
    add: "Додати",
    addOpen: "Додати позицію",
    addDone: "Готово",
    nameRequired: "Введіть назву.",
    nameTooLong: "Назва має містити не більше 80 символів.",
    addFailed: (name: string): string => `Не вдалося зберегти «${name}». Додайте ще раз.`,
    toggleStatus: (name: string, status: string, next: string): string =>
      `${name}: ${status}. Змінити на «${next}»`,
    statusFailed: (name: string): string =>
      `Не вдалося змінити статус «${name}». Спробуйте ще раз.`,
    loading: "Завантажуємо позиції…",
    loadFailed: "Не вдалося завантажити позиції.",
    offlineMessage:
      "Немає мережі. Збережені позиції з'являться, коли вона повернеться. Нові можна додавати вже зараз.",
    retry: "Спробувати ще",
    emptyMessage: "Тут ще немає позицій. Додайте те, що тримаєте вдома: порошок, мило, губки.",
    addFirst: "Додати першу позицію",
    sort: "Сортувати",
  },
  pharmacy: {
    title: "Аптечка",
    documentTitle: "Аптечка · Домашні запаси",
    emptyMessage: "В аптечці ще немає позицій. Додайте першу.",
  },
  groceries: {
    title: "Продукти",
    documentTitle: "Продукти · Домашні запаси",
    emptyMessage: "Продуктів ще немає. Додайте першу позицію.",
  },
  /** Підписи категорій за модулем і id категорії: їх показують і модуль, і список покупок. */
  categories: {
    pharmacy: {
      pain: "Знеболювальні",
      fever: "Від температури",
      antiseptics: "Антисептики",
      dressings: "Перев’язувальні",
      allergy: "Від алергії",
      stomach: "Шлунок",
      vitamins: "Вітаміни",
      other: "Інше",
    },
    groceries: {
      produce: "Овочі та фрукти",
      meatFish: "М’ясо та риба",
      dairy: "Молочне",
      bread: "Хліб",
      grains: "Крупи та макарони",
      preserves: "Консервація",
      drinks: "Напої",
      sweets: "Солодощі",
      saucesSpices: "Соуси та спеції",
      vegan: "Веган",
      other: "Інше",
    },
    /** Id з `CHEMICAL_CATEGORIES` (modules/chemicals/consts/categories.ts). */
    chemicals: {
      laundry: "Пральня",
      kitchen: "Кухня",
      bathroom: "Ванна",
      cleaning: "Прибирання",
      other: "Інше",
    },
  },
  shopping: {
    cartLabel: "У кошику",
    markAll: "Відмітити всі",
    unmarkAll: "Зняти всі відмітки",
    cartToggle: (name: string): string => `У кошику: ${name}`,
    finish: (count: number): string => `Завершити покупки (${count})`,
    finishFailed: "Не вдалося завершити покупки. Спробуйте ще раз.",
    title: "Список покупок",
    documentTitle: "Список покупок · Домашні запаси",
    /** Категорія, якої не знає ця версія застосунку. */
    unknownCategory: "Інше",
    loading: "Завантажуємо список…",
    loadFailed: "Не вдалося завантажити список покупок.",
    offlineMessage: "Немає мережі. Список з'явиться, коли вона повернеться.",
    retry: "Спробувати ще",
    emptyMessage: "Усе є — купувати нічого",
    openChemicals: "Перейти до хімії",
  },
  settings: {
    title: "Налаштування",
    documentTitle: "Налаштування · Домашні запаси",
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
