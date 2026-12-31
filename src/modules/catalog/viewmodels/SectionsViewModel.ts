import { uk } from "../../../shared/i18n/uk.ts";
import { byName } from "../../../shared/utils/compareItems.ts";
import { ViewModel } from "../../../shared/viewmodel/ViewModel.ts";
import { CATALOG_PAGES } from "../consts/pages.ts";
import type { CatalogItem } from "../entities/catalogItem.ts";
import type { CatalogSection } from "../entities/section.ts";
import type { CatalogStore } from "../stores/CatalogStore.ts";
import type { CatalogPage } from "../types/catalog.ts";
import type {
  CategoryRowView,
  HiddenSectionView,
  ItemWithoutSectionView,
  PageOption,
  SectionRowView,
  SectionsView,
} from "../types/sectionsView.ts";
import { shownCategory, visibleCategories } from "../utils/categories.ts";
import { itemsWithoutSection } from "../utils/itemsWithoutSection.ts";
import { SECTION_ICON_OPTIONS, sectionIcon } from "../utils/sectionIcon.ts";
import { visibleSections } from "../utils/sections.ts";
import { CatalogDialog, type CatalogDialogStore } from "./CatalogDialog.ts";

type SectionsStore = CatalogDialogStore & Pick<CatalogStore, "retry">;

/**
 * «Розділи й категорії» в «Налаштуваннях» (REQ-CAT-01, REQ-CAT-02): дерево розділів «Запасів» чи
 * «Речей» з категоріями й кількістю позицій, панель `dialog` змінює розділи й категорії. Чиї розділи
 * показано — параметр адреси, тож вибір переживає «Назад» і перезавантаження; без нього чи з
 * невідомим — «Запаси». Поки каталог завантажується чи не завантажився, змінювати його не можна.
 */
export class SectionsViewModel extends ViewModel<SectionsView, [page: string | undefined]> {
  private readonly store: SectionsStore;
  private readonly pagePath: (page: CatalogPage) => string;
  /** Сторінка, чиї розділи показано. */
  private readonly page: CatalogPage;
  /** Меню, форми й підтвердження. */
  readonly dialog: CatalogDialog;

  constructor(
    store: SectionsStore,
    pagePath: (page: CatalogPage) => string,
    page: string | undefined,
  ) {
    const knownPage = CATALOG_PAGES.find((known): boolean => known === page) ?? "stocks";
    const dialog = new CatalogDialog(store, knownPage);
    super([store.state, dialog.state]);
    this.store = store;
    this.dialog = dialog;
    this.pagePath = pagePath;
    this.page = knownPage;
  }

  protected createView(): SectionsView {
    const state = this.store.state.getState();
    const { items, loading, loadFailed, writeFailed } = state;
    const hidden = this.pageSections().filter((section): boolean => section.hidden);
    const withoutSection = itemsWithoutSection(state).filter(
      ({ page }): boolean => page === this.page,
    );
    const t = uk.catalog;
    return {
      texts: {
        title: t.title,
        documentTitle: t.documentTitle,
        pagesLabel: t.pagesLabel,
        newSection: t.newSection,
        addCategory: t.addCategory,
        restore: t.restore,
        itemsWithoutSectionHint: t.itemsWithoutSectionHint,
        delete: t.delete,
        cancel: t.cancel,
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
      hidden:
        hidden.length > 0
          ? {
              label: t.hiddenSections(hidden.length),
              sections: hidden.map(({ id, name, icon }): HiddenSectionView => ({
                id,
                name,
                icon: sectionIcon(icon),
                restoreLabel: t.restoreSection(name),
              })),
            }
          : null,
      withoutSection:
        withoutSection.length > 0
          ? {
              label: t.itemsWithoutSection(withoutSection.length),
              items: withoutSection
                .toSorted(byName)
                .map(({ id, name }): ItemWithoutSectionView => ({
                  id,
                  name,
                  deleteLabel: t.deleteItem(name),
                })),
            }
          : null,
      canEdit: !loading && !loadFailed,
      loadError: loadFailed ? t.loadFailed : null,
      writeError: writeFailed ? t.writeFailed : null,
      icons: SECTION_ICON_OPTIONS,
      dialog: this.dialog.view(),
    };
  }

  readonly retry = (): void => this.store.retry();

  /** «Повернути» прихований розділ: на своє місце, з усіма позиціями. */
  readonly restoreSection = (sectionId: string): void => {
    this.store.setSectionHidden(sectionId, false);
  };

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
      addCategoryLabel: uk.catalog.addCategoryTo(section.name),
      categories: categories.map(({ id, name, tone }): CategoryRowView => ({
        id,
        name,
        tone,
        itemCount: shownIds
          ? uk.catalog.itemCount(shownIds.filter((shownId): boolean => shownId === id).length)
          : null,
        actionsLabel: uk.catalog.categoryActions(name),
      })),
    };
  }
}
