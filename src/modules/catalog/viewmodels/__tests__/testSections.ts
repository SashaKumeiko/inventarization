import { provide, ViewModelContainer } from "../../../../shared/viewmodel/ViewModelContainer.ts";
import { createTestCatalogStore } from "../../stores/__tests__/fakeCatalogApi.ts";
import { SectionsViewModel } from "../SectionsViewModel.ts";

// Тести компонентів stores не імпортують, а документи їм потрібні ті самі.
export {
  CUSTOM_SECTION_ID,
  sectionChangesDocument,
} from "../../stores/__tests__/fakeCatalogApi.ts";

export const testPagePath = (page: string): string => `/sections/${page}`;

/** Запущений store над підміненим api і контейнер з viewmodel екрана «Розділи й категорії». */
export function createTestSections(): ReturnType<typeof createTestCatalogStore> & {
  container: ViewModelContainer;
} {
  const test = createTestCatalogStore();
  test.store.start({ householdId: "h1", uid: "u1" });
  return {
    ...test,
    container: new ViewModelContainer([
      provide(
        SectionsViewModel,
        (page): SectionsViewModel => new SectionsViewModel(test.store, testPagePath, page),
      ),
    ]),
  };
}
