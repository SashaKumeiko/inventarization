import { ITEM_QUANTITY_MAX } from "../../../shared/consts/item.ts";

/** Найбільша довжина назви списку (REQ-TRIP-02); така сама межа — у `firestore.rules`. */
export const TRIP_LIST_NAME_MAX_LENGTH = 40;

/** Найбільша кількість позиції в списку — як у позицій запасів; така сама межа — у `firestore.rules`. */
export const TRIP_ENTRY_QUANTITY_MAX = ITEM_QUANTITY_MAX;

/** Активних списків — від 0 до 10 (REQ-TRIP-02). Правила документів не рахують — перевіряє store. */
export const ACTIVE_TRIP_LISTS_MAX = 10;

/** Архівних списків — до 20 (REQ-TRIP-12); двадцять перший — лише замість одного з архівних. */
export const ARCHIVED_TRIP_LISTS_MAX = 20;
