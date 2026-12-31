import type { LucideIcon } from "lucide-react";
import type { CatalogPage, CategoryTone } from "./catalog.ts";

/** Сторінка в перемикачі над деревом. */
export interface PageOption {
  page: CatalogPage;
  label: string;
  path: string;
  /** Її розділи показано зараз. */
  current: boolean;
}

export interface CategoryRowView {
  id: string;
  name: string;
  tone: CategoryTone;
  /** Кількість позицій; `null` — ще не відома. */
  itemCount: string | null;
  actionsLabel: string;
}

/** Розділ у дереві. */
export interface SectionRowView {
  id: string;
  name: string;
  icon: LucideIcon;
  categoryCount: string;
  actionsLabel: string;
  addCategoryLabel: string;
  categories: readonly CategoryRowView[];
}

/** Іконка в сітці вибору. */
export interface IconOption {
  key: string;
  icon: LucideIcon;
  /** Назва для читача екрана. */
  label: string;
}

/** Прихований розділ: його можна лише повернути. */
export interface HiddenSectionView {
  id: string;
  name: string;
  icon: LucideIcon;
  restoreLabel: string;
}

/** Позиція, розділу якої вже немає. */
export interface ItemWithoutSectionView {
  id: string;
  name: string;
  deleteLabel: string;
}

export type MenuActionId = "edit" | "up" | "down" | "hide" | "delete";

/** Дія в меню [⋯]. */
export interface MenuActionView {
  id: MenuActionId;
  label: string;
  enabled: boolean;
  /** Чому дія неактивна, якщо цього не видно з самого меню. */
  hint: string | null;
}

/** Відкрита панель: меню [⋯], форма розділу чи категорії або підтвердження. */
export type CatalogDialogView =
  | { kind: "menu"; title: string; actions: readonly MenuActionView[] }
  | {
      kind: "section";
      /** Нового ще немає, тож «без змін» він не буває; те саме в категорії. */
      isNew: boolean;
      title: string;
      name: string;
      /**
       * Ключ іконки; у зміненого новішою версією може бути невідомий — тоді в сітці не вибрано
       * нічого.
       */
      icon: string;
      submitLabel: string;
    }
  | { kind: "category"; isNew: boolean; title: string; name: string; submitLabel: string }
  | {
      kind: "confirm";
      title: string;
      /** Що зміниться або чому дія вже неможлива. */
      message: string;
      canConfirm: boolean;
    };

export interface SectionsView {
  texts: {
    title: string;
    documentTitle: string;
    pagesLabel: string;
    newSection: string;
    addCategory: string;
    restore: string;
    itemsWithoutSectionHint: string;
    delete: string;
    cancel: string;
    nameLabel: string;
    iconLabel: string;
    previewLabel: string;
    loading: string;
    retry: string;
  };
  /** Перемикач «Запаси | Речі». */
  pages: readonly PageOption[];
  content: "loading" | "tree";
  sections: readonly SectionRowView[];
  /** Згорнута група «Приховані (N)»; `null` — прихованих немає. */
  hidden: { label: string; sections: readonly HiddenSectionView[] } | null;
  /** «Без розділу (N)»; `null` — таких позицій немає або каталог ще не відомий. */
  withoutSection: { label: string; items: readonly ItemWithoutSectionView[] } | null;
  /** Каталог завантажено: показане збігається з базою, тож його можна змінювати. */
  canEdit: boolean;
  loadError: string | null;
  writeError: string | null;
  icons: readonly IconOption[];
  dialog: CatalogDialogView | null;
}
