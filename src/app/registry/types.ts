import type { LucideIcon } from "lucide-react";
import type { ComponentType } from "react";
import type { MODULE_PAGE_IDS } from "./pages.ts";

/**
 * Стан користувача, якому показується маршрут: `public` — гість, що не увійшов (вхід);
 * `signedIn` — увійшов, але не має домогосподарства (онбординг); `member` — учасник
 * домогосподарства. Маршрут бачить лише користувач саме в цьому стані. Маршрути `member`
 * показуються в макеті з шапкою й меню сторінок, решта — без макета.
 */
export type AccessLevel = "public" | "signedIn" | "member";

/** Сторінка, на яку модуль додає екрани учасника (`MODULE_PAGE_IDS`, ADR-030). */
export type ModulePageId = (typeof MODULE_PAGE_IDS)[number];

/**
 * Сторінка меню екранів учасника (ADR-030): сторінки модулів — «Запаси», «Речі» (обидві з нижньою
 * панеллю) і «Валіза» — та «Налаштування», що належать оболонці.
 */
export type PageId = ModulePageId | "settings";

/**
 * Екран модуля за абсолютною адресою `path` (наприклад, `/chemicals/:itemId`). Екран учасника
 * належить сторінці меню `page`.
 */
export type ModuleRoute = {
  path: string;
  Component: ComponentType;
} & ({ access: Exclude<AccessLevel, "member"> } | { access: "member"; page: ModulePageId });

/**
 * Розділ — пункт нижньої панелі сторінки `page` (ADR-033). Панель є лише на сторінках, у яких є
 * розділи, і показує розділи лише поточної сторінки.
 */
export interface NavEntry {
  page: ModulePageId;
  /** Адреса маршруту рівня `member` тієї самої сторінки `page`. */
  path: string;
  /** Підпис з `shared/i18n/uk.ts`. */
  label: string;
  icon: LucideIcon;
  /** Позиція на панелі: менше число — лівіше. */
  order: number;
  /**
   * Закріплений розділ стоїть першим незалежно від `order` і не гортається стрілками; решта
   * гортається групами на один пункт менше (ADR-031). На панелі — не більше одного.
   */
  pinned?: true;
}

/** Закріплений розділ і групи решти розділів нижньої панелі (ADR-031). */
export interface SectionGroups {
  pinned: NavEntry | null;
  groups: readonly (readonly NavEntry[])[];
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
  /** Розділи модуля на нижніх панелях сторінок; модуль може мати кілька розділів. */
  nav?: readonly NavEntry[];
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
