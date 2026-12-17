import type { LucideIcon } from "lucide-react";
import type { ComponentType } from "react";

/**
 * Стан користувача, якому показується маршрут: `public` — гість, що не увійшов (вхід);
 * `signedIn` — увійшов, але не має домогосподарства (онбординг); `member` — учасник
 * домогосподарства. Маршрут бачить лише користувач саме в цьому стані. Маршрути `member`
 * показуються з нижньою панеллю, решта — без неї.
 */
export type AccessLevel = "public" | "signedIn" | "member";

/** Екран модуля за абсолютною адресою `path` (наприклад, `/chemicals/:itemId`). */
export interface ModuleRoute {
  path: string;
  access: AccessLevel;
  Component: ComponentType;
}

/** Пункт нижньої навігації. */
export interface NavEntry {
  /** Адреса маршруту рівня `member`. */
  path: string;
  /** Підпис з `shared/i18n/uk.ts`. */
  label: string;
  icon: LucideIcon;
  /** Позиція на панелі: менше число — лівіше. */
  order: number;
}

/** Що отримує модуль, коли відоме домогосподарство користувача. */
export interface ModuleContext {
  householdId: string;
  /** Хто увійшов: його uid записується в `updatedBy`. */
  uid: string;
}

/**
 * Опис модуля для оболонки застосунку (ADR-015, ADR-018). Запис робиться в `app/`,
 * екрани й функції беруться з `index.ts` модуля: модулі не імпортують `app/`.
 */
export interface AppModule {
  id: string;
  routes: ModuleRoute[];
  nav?: NavEntry;
  /** Секція екрана «Налаштування» з власним заголовком; секції йдуть у порядку реєстрації. */
  settingsSection?: ComponentType;
  /**
   * Запуск підписок, коли відомий `householdId`. Модуль зі `start` — модуль даних: його `reset`
   * викликається й без виходу, коли домогосподарство зникло чи змінилося.
   */
  start?: (context: ModuleContext) => void;
  /** Відписка й очищення стану при виході з акаунта. */
  reset?: () => void;
}
