/** Найбільша довжина назви розділу (REQ-CAT-02); такі самі межі — у `firestore.rules`. */
export const SECTION_NAME_MAX_LENGTH = 24;

/** Найбільша довжина ключа іконки розділу. */
export const SECTION_ICON_MAX_LENGTH = 40;

/** Найбільша довжина назви категорії (REQ-CAT-05). */
export const CATEGORY_NAME_MAX_LENGTH = 30;

/** Скільки документів Firestore змінює один batch. */
export const MAX_BATCH_WRITES = 500;
