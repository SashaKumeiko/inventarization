import { createStore, type StoreApi } from "zustand/vanilla";
import { uk } from "../../../shared/i18n/uk.ts";
import { itemNameError } from "../../../shared/utils/itemValidators.ts";
import { ViewModel } from "../../../shared/viewmodel/ViewModel.ts";
import { NEW_SECTION_ICON } from "../consts/defaultSections.ts";
import { SECTION_NAME_MAX_LENGTH } from "../consts/limits.ts";
import { CATALOG_PAGES } from "../consts/pages.ts";
import type { CatalogItem } from "../entities/catalogItem.ts";
import type { CatalogSection, Section } from "../entities/section.ts";
import type { CatalogStore } from "../stores/CatalogStore.ts";
import type { CatalogPage } from "../types/catalog.ts";
import type { SectionInput } from "../types/sectionInput.ts";
import type {
  CategoryRowView,
  PageOption,
  SectionDialogView,
  SectionRowView,
  SectionsView,
} from "../types/sectionsView.ts";
import { shownCategory, visibleCategories } from "../utils/categories.ts";
import { SECTION_ICON_OPTIONS, sectionIcon } from "../utils/sectionIcon.ts";
import { visibleSections } from "../utils/sections.ts";

/** Відкрита панель; `original` — розділ на момент відкриття: з ним порівнюються зміни (ADR-009). */
type DialogState =
  | { kind: null }
  | { kind: "create" }
  | { kind: "menu" | "edit"; original: Section };

const CLOSED: DialogState = { kind: null };

/**
 * «Розділи й категорії» в «Налаштуваннях» (REQ-CAT-01, REQ-CAT-02): дерево розділів «Запасів» чи
 * «Речей» з категоріями й кількістю позицій, створення й редагування розділу. Чиї розділи показано —
 * параметр адреси, тож вибір переживає «Назад» і перезавантаження; без нього чи з невідомим —
 * «Запаси». Поки каталог завантажується чи не завантажився, змінювати його не можна.
 */
export class SectionsViewModel extends ViewModel<SectionsView, [page: string | undefined]> {
  private readonly store: Pick<CatalogStore, "state" | "retry" | "createSection" | "updateSection">;
  private readonly dialog: StoreApi<DialogState>;
  private readonly pagePath: (page: CatalogPage) => string;
  /** Сторінка, чиї розділи показано. */
  private readonly page: CatalogPage;

  constructor(
    store: Pick<CatalogStore, "state" | "retry" | "createSection" | "updateSection">,
    pagePath: (page: CatalogPage) => string,
    page: string | undefined,
  ) {
    const dialog = createStore<DialogState>()((): DialogState => CLOSED);
    super([store.state, dialog]);
    this.store = store;
    this.dialog = dialog;
    this.pagePath = pagePath;
    this.page = CATALOG_PAGES.find((known): boolean => known === page) ?? "stocks";
  }

  protected createView(): SectionsView {
    const { items, loading, loadFailed, writeFailed } = this.store.state.getState();
    const t = uk.catalog;
    return {
      texts: {
        title: t.title,
        documentTitle: t.documentTitle,
        pagesLabel: t.pagesLabel,
        newSection: t.newSection,
        edit: t.edit,
        nameLabel: t.nameLabel,
        iconLabel: t.iconLabel,
        previewLabel: t.previewLabel,
        loading: t.loading,
        retry: t.retry,
      },
      pages: CATALOG_PAGES.map((page): PageOption => ({
        page,
        label: uk.menu[page],
        path: this.pagePath(page),
        current: page === this.page,
      })),
      content: loading && !loadFailed ? "loading" : "tree",
      sections: visibleSections(this.pageSections()).map((section): SectionRowView =>
        this.row(section, items),
      ),
      canEdit: !loading && !loadFailed,
      loadError: loadFailed ? t.loadFailed : null,
      writeError: writeFailed ? t.writeFailed : null,
      icons: SECTION_ICON_OPTIONS,
      dialog: this.dialogView(),
    };
  }

  readonly retry = (): void => this.store.retry();

  readonly openCreate = (): void => this.dialog.setState({ kind: "create" }, true);

  /** Меню [⋯] розділу. */
  readonly openMenu = (sectionId: string): void => {
    const original = this.pageSections().find(({ id }): boolean => id === sectionId);
    if (original) {
      this.dialog.setState({ kind: "menu", original }, true);
    }
  };

  /** «Редагувати» в меню [⋯]. */
  readonly openEdit = (): void => {
    const state = this.dialog.getState();
    if (state.kind === "menu") {
      this.dialog.setState({ kind: "edit", original: state.original }, true);
    }
  };

  readonly closeDialog = (): void => this.dialog.setState(CLOSED, true);

  /**
   * Записує новий чи змінений розділ, у зміненого — лише змінені поля. Повертає текст помилки або
   * `null`, і тоді панель закривається.
   */
  readonly save = ({ name: value, icon }: SectionInput): string | null => {
    const name = value.trim();
    const nameError = itemNameError(name, uk.catalog, SECTION_NAME_MAX_LENGTH);
    if (nameError !== null) return nameError;
    if (!this.write({ name, icon })) return uk.catalog.refused;
    this.closeDialog();
    return null;
  };

  private write({ name, icon }: SectionInput): boolean {
    const state = this.dialog.getState();
    if (state.kind === "edit") {
      const { original } = state;
      return this.store.updateSection(original.id, {
        ...(name !== original.name && { name }),
        ...(icon !== original.icon && { icon }),
      });
    }
    return state.kind === "create" && this.store.createSection(this.page, { name, icon });
  }

  private pageSections(): readonly CatalogSection[] {
    return this.store.state.getState().sections[this.page];
  }

  private row(section: CatalogSection, items: readonly CatalogItem[] | null): SectionRowView {
    const categories = visibleCategories(section);
    // Прихована чи невідома категорія позиції рахується в «Інше», як її показують інші екрани.
    const shownIds = items
      ?.filter(({ sectionId }): boolean => sectionId === section.id)
      .map(({ categoryId }): string => shownCategory(section, categoryId).id);
    return {
      id: section.id,
      name: section.name,
      icon: sectionIcon(section.icon),
      categoryCount: uk.catalog.categoryCount(categories.length),
      actionsLabel: uk.catalog.sectionActions(section.name),
      categories: categories.map(({ id, name, tone }): CategoryRowView => ({
        id,
        name,
        tone,
        itemCount: shownIds
          ? uk.catalog.itemCount(shownIds.filter((shownId): boolean => shownId === id).length)
          : null,
      })),
    };
  }

  /** Панель розділу, якого вже немає (видалила інша людина), закривається. */
  private dialogView(): SectionDialogView | null {
    const state = this.dialog.getState();
    const t = uk.catalog;
    if (state.kind === null) return null;
    if (state.kind === "create") {
      return {
        kind: "create",
        title: t.newSection,
        name: "",
        icon: NEW_SECTION_ICON,
        submitLabel: t.create,
      };
    }
    const { kind, original } = state;
    if (!this.pageSections().some(({ id }): boolean => id === original.id)) return null;
    return kind === "menu"
      ? { kind, title: original.name }
      : {
          kind,
          title: t.editTitle,
          name: original.name,
          icon: original.icon,
          submitLabel: t.save,
        };
  }
}
