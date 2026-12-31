import { createStore, type StoreApi } from "zustand/vanilla";
import {
  type CatalogSection,
  type CatalogState,
  INITIAL_CATALOG_STATE,
} from "../../../catalog/index.ts";
import { provide, ViewModelContainer } from "../../../../shared/viewmodel/ViewModelContainer.ts";
import { createTestBelongingsStore } from "../../stores/__tests__/fakeBelongingsApi.ts";
import { BelongingsListSettingsStore } from "../../stores/BelongingsListSettingsStore.ts";
import { BelongingsSectionViewModel } from "../BelongingsSectionViewModel.ts";

export { belongingDocument, stockDocument } from "../../stores/__tests__/fakeBelongingsApi.ts";

/**
 * Запущений store речей з підміненим api, сортування й мережа; `createViewModel` — екран розділу,
 * а `container` віддає такий екземпляр тесту компонента.
 */
export function createTestBelongingsSection(): ReturnType<typeof createTestBelongingsStore> & {
  createViewModel: (section: string | undefined) => BelongingsSectionViewModel;
  container: ViewModelContainer;
  connectivity: StoreApi<{ online: boolean }>;
  /** Завантажений каталог без змін користувача; тест змінює його через `setSections`. */
  catalog: StoreApi<CatalogState>;
  /** Розділи «Речей» — перелік після `change` над поточним. */
  setSections: (change: (sections: readonly CatalogSection[]) => readonly CatalogSection[]) => void;
} {
  const belongings = createTestBelongingsStore();
  belongings.store.start({ householdId: "h1", uid: "u1" });
  const settings = new BelongingsListSettingsStore();
  const connectivity = createStore<{ online: boolean }>()((): { online: boolean } => ({
    online: true,
  }));
  const catalog = createStore<CatalogState>()((): CatalogState => ({
    ...INITIAL_CATALOG_STATE,
    loading: false,
  }));
  const createViewModel = (section: string | undefined): BelongingsSectionViewModel =>
    new BelongingsSectionViewModel(belongings.store, settings, connectivity, catalog, section);
  const container = new ViewModelContainer([provide(BelongingsSectionViewModel, createViewModel)]);
  return {
    ...belongings,
    createViewModel,
    container,
    connectivity,
    catalog,
    setSections: (change): void =>
      catalog.setState(({ sections }): Partial<CatalogState> => ({
        sections: { ...sections, belongings: change(sections.belongings) },
      })),
  };
}

/** Власний розділ «Книжки» з категоріями «Дитячі», «Інше». */
export const OWN_SECTION_ID = "Books000000000000000";
export const OWN_CATEGORY_ID = "Kids0000000000000000";

export const ownSection: CatalogSection = {
  id: OWN_SECTION_ID,
  page: "belongings",
  name: "Книжки",
  icon: "book-open",
  order: 6,
  hidden: false,
  categories: [
    {
      id: OWN_CATEGORY_ID,
      sectionId: OWN_SECTION_ID,
      name: "Дитячі",
      tone: "plum",
      order: 0,
      hidden: false,
    },
    {
      id: "other",
      sectionId: OWN_SECTION_ID,
      name: "Інше",
      tone: "neutral",
      order: 1,
      hidden: false,
    },
  ],
};

/** Зміна одного розділу для `setSections`. */
export function patchSection(
  id: string,
  changes: Partial<CatalogSection>,
): (sections: readonly CatalogSection[]) => readonly CatalogSection[] {
  return (sections): readonly CatalogSection[] =>
    sections.map((section): CatalogSection =>
      section.id === id ? { ...section, ...changes } : section,
    );
}

/** Категорію розділу видалено: вбудовану каталог ховає (REQ-CAT-06). */
export function hideCategory(
  sectionId: string,
  categoryId: string,
): (sections: readonly CatalogSection[]) => readonly CatalogSection[] {
  return (sections): readonly CatalogSection[] =>
    sections.map((section): CatalogSection =>
      section.id === sectionId
        ? {
            ...section,
            categories: section.categories.map((category): CatalogSection["categories"][number] =>
              category.id === categoryId ? { ...category, hidden: true } : category,
            ),
          }
        : section,
    );
}
