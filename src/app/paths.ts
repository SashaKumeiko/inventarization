/**
 * Сторінка «Налаштування»: адреса без розділу веде на перший розділ `SETTINGS_START_PATH`
 * (ADR-035).
 */
export const SETTINGS_PATH = "/settings";

/** Розділ «Домогосподарство» модуля `household` — перший розділ «Налаштувань». */
export const SETTINGS_HOUSEHOLD_PATH = `${SETTINGS_PATH}/household`;

/** Розділ «Акаунт» оболонки (`app/settings`): хто увійшов і вихід. */
export const SETTINGS_ACCOUNT_PATH = `${SETTINGS_PATH}/account`;

/** Перший розділ «Налаштувань»: на нього веде пункт меню й адреса `SETTINGS_PATH`. */
export const SETTINGS_START_PATH = SETTINGS_HOUSEHOLD_PATH;

/** Список побутової хімії модуля `chemicals`. */
export const CHEMICALS_PATH = "/chemicals";

export const PHARMACY_PATH = "/pharmacy";
export const GROCERIES_PATH = "/groceries";

/** Заглушка сторінки «Валіза» модуля `trip` (NAV-02; наповнення — TRIP-01, TRIP-02). */
export const TRIP_PATH = "/trip";

/** Список покупок модуля `shopping`. */
export const SHOPPING_PATH = "/shopping";

/** У MVP — список покупок (SHOP-02). */
export const START_PATH = SHOPPING_PATH;

/** Екран входу модуля `auth`: сюди захист маршрутів веде гостя (AUTH-01). */
export const LOGIN_PATH = "/login";
