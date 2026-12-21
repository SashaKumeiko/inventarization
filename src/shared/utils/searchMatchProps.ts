import type { ListSearchView } from "../types/listSearch.ts";

export interface SearchMatchProps {
  "data-match": "current" | "other" | undefined;
  "aria-current": "true" | undefined;
}

/** Атрибути підсвітки рядка, що збігся з пошуком: поточний виділяється сильніше за інші. */
export function searchMatchProps(
  search: Pick<ListSearchView, "currentId" | "matchIds"> | null,
  rowId: string,
): SearchMatchProps {
  const isCurrent = rowId === search?.currentId;
  return {
    "data-match": isCurrent
      ? "current"
      : search?.matchIds.includes(rowId) === true
        ? "other"
        : undefined,
    "aria-current": isCurrent ? "true" : undefined,
  };
}
