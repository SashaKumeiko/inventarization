export const MODULE_IDS = ["chemicals", "pharmacy", "groceries"] as const;

/** Найбільша довжина назви в символах. */
export const ITEM_NAME_MAX_LENGTH = 80;

/** Найбільша кількість: така сама межа в `firestore.rules` (`isValidOptionalQuantity`). */
export const ITEM_QUANTITY_MAX = 1_000_000_000;

/** Кількість нової позиції у формі додавання. */
export const NEW_ITEM_QUANTITY = 1;
