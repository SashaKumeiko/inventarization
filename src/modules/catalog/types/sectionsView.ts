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
}

/** Розділ у дереві. */
export interface SectionRowView {
  id: string;
  name: string;
  icon: LucideIcon;
  categoryCount: string;
  actionsLabel: string;
  categories: readonly CategoryRowView[];
}

/** Іконка в сітці вибору. */
export interface IconOption {
  key: string;
  icon: LucideIcon;
  /** Назва для читача екрана. */
  label: string;
}

/** Відкрита панель: форма розділу або меню [⋯]. */
export type SectionDialogView =
  | { kind: "menu"; title: string }
  | {
      kind: "create" | "edit";
      title: string;
      name: string;
      /**
       * Ключ іконки; у зміненого новішою версією може бути невідомий — тоді в сітці не вибрано
       * нічого.
       */
      icon: string;
      submitLabel: string;
    };

export interface SectionsView {
  texts: {
    title: string;
    documentTitle: string;
    pagesLabel: string;
    newSection: string;
    edit: string;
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
  /** Каталог завантажено: показане збігається з базою, тож його можна змінювати. */
  canEdit: boolean;
  loadError: string | null;
  writeError: string | null;
  icons: readonly IconOption[];
  dialog: SectionDialogView | null;
}
