/** Екран «Налаштування» належить оболонці: його складають секції модулів (ADR-018). */
export const SETTINGS_PATH = "/settings";

/** Список побутової хімії модуля `chemicals`. */
export const CHEMICALS_PATH = "/chemicals";

export const PHARMACY_PATH = "/pharmacy";
export const GROCERIES_PATH = "/groceries";

/** Список покупок модуля `shopping`. */
export const SHOPPING_PATH = "/shopping";

/** У MVP — список покупок (SHOP-02). */
export const START_PATH = SHOPPING_PATH;

/** Екран входу модуля `auth`: сюди захист маршрутів веде гостя (AUTH-01). */
export const LOGIN_PATH = "/login";

/** `id` маршруту-макета з нижньою панеллю (`AppLayout`) у дереві `composition/appRoutes.tsx`. */
export const BOTTOM_NAV_ROUTE_ID = "bottom-nav-layout";
