/** Екран «Налаштування» належить оболонці: його складають секції модулів (ADR-018). */
export const SETTINGS_PATH = "/settings";

/** Список побутової хімії модуля `chemicals`. */
export const CHEMICALS_PATH = "/chemicals";

/** Поки немає списку покупок — список хімії (CHEM-02). */
export const START_PATH = CHEMICALS_PATH;

/** Екран входу модуля `auth`: сюди захист маршрутів веде гостя (AUTH-01). */
export const LOGIN_PATH = "/login";

/** `id` маршруту-макета з нижньою панеллю (`AppLayout`) у дереві `composition/appRoutes.tsx`. */
export const BOTTOM_NAV_ROUTE_ID = "bottom-nav-layout";
