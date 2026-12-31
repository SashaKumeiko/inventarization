import type { CatalogState } from "../types/catalogState.ts";
import { buildCatalog } from "../utils/buildCatalog.ts";

/** Поки змін користувача немає — типові розділи й категорії. */
export const INITIAL_CATALOG_STATE: CatalogState = {
  sections: buildCatalog([], []),
  sectionsConfirmed: false,
  sectionDocumentIds: [],
  items: null,
  itemsConfirmed: false,
  loading: true,
  loadFailed: false,
  writeFailed: false,
};
