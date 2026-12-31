/**
 * Сторінка «Налаштування»: адреса без розділу веде на перший розділ `SETTINGS_START_PATH`
 * (ADR-035).
 */
export const SETTINGS_PATH = "/settings";

/**
 * Розділ «Розділи» модуля `catalog` — перший розділ «Налаштувань»; без параметра — розділи
 * «Запасів».
 */
export const SETTINGS_SECTIONS_PATH = `${SETTINGS_PATH}/sections`;

/** Розділ «Домогосподарство» модуля `household`. */
export const SETTINGS_HOUSEHOLD_PATH = `${SETTINGS_PATH}/household`;

/** Розділ «Акаунт» оболонки (`app/settings`): хто увійшов і вихід. */
export const SETTINGS_ACCOUNT_PATH = `${SETTINGS_PATH}/account`;

/** Перший розділ «Налаштувань»: на нього веде пункт меню й адреса `SETTINGS_PATH`. */
export const SETTINGS_START_PATH = SETTINGS_SECTIONS_PATH;

/** Список покупок модуля `shopping`. */
export const SHOPPING_PATH = "/shopping";

/** У MVP — список покупок (SHOP-02). */
export const START_PATH = SHOPPING_PATH;

/** Екран входу модуля `auth`: сюди захист маршрутів веде гостя (AUTH-01). */
export const LOGIN_PATH = "/login";
