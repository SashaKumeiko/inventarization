/**
 * Модулі, чиї позиції лежать у спільній підколекції `households/{id}/items` (REQ-DATA-02).
 * У MVP — лише хімія; аптечка й разові позиції списку покупок додадуть свої значення.
 */
export const MODULE_IDS = ["chemicals"] as const;

/** Найбільша довжина назви в символах (`[...name].length`); те саме число — у `firestore.rules`. */
export const ITEM_NAME_MAX_LENGTH = 80;
