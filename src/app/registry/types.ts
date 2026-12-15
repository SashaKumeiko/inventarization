import type { LucideIcon } from "lucide-react";
import type { RouteObject } from "react-router";

/** Пункт нижньої навігації, як його описує модуль. */
export interface ModuleNavEntry {
  /** Шлях, на який веде пункт; має збігатися з одним із маршрутів модуля. */
  path: string;
  /** Підпис з `shared/i18n/uk.ts`. */
  label: string;
  icon: LucideIcon;
  /** Позиція на панелі: менше число — лівіше. */
  order: number;
}

/**
 * Опис модуля для оболонки застосунку (ADR-015): його маршрути і, за потреби,
 * пункт нижньої навігації. Маршрути вкладаються в загальний макет з панеллю.
 */
export interface AppModule {
  id: string;
  routes: RouteObject[];
  nav?: ModuleNavEntry;
}

/** Готовий пункт нижньої панелі для відображення. */
export interface NavItem {
  moduleId: string;
  path: string;
  label: string;
  icon: LucideIcon;
  /** Активний лише при точному збігу шляху (для `/`, інакше він активний завжди). */
  end: boolean;
}
