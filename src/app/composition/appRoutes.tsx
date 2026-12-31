import { Navigate, type RouteObject } from "react-router";
import { AccessGate } from "../access/index.ts";
import { stockSectionPath } from "../../modules/stocks/index.ts";
import { ErrorScreen } from "../error/index.ts";
import { AppLayout, RootLayout } from "../layout/index.ts";
import { SETTINGS_PATH, SETTINGS_START_PATH, START_PATH } from "../paths.ts";
import { PAGE_IDS, pageRouteId } from "../registry/pages.ts";
import type { AccessLevel, AppModule, ModuleRoute, PageId } from "../registry/types.ts";

/**
 * Розділи запасів, які до CAT-04 мали власні адреси (`/chemicals`): закладки й відкриті вкладки
 * ведуть на нові. Нові розділи сюди не додаються.
 */
const OLD_STOCK_SECTIONS = ["groceries", "chemicals", "pharmacy"];

/**
 * Дерево маршрутів (ADR-018, ADR-030): кореневий макет з підказкою оновлення; під ним маршрути
 * `modules` за рівнями доступу. Екрани учасника — у макеті з шапкою й меню, згруповані за
 * сторінками: маршрут-сторінка без адреси має `id` від `pageRouteId`, за яким макет знаходить
 * активну сторінку. Решта екранів — без макета. `/` і невідома адреса ведуть на стартову
 * сторінку, `/settings` — на перший розділ «Налаштувань» (ADR-035), старі адреси запасів — на
 * нові (ADR-040). Помилку рендеру будь-якого
 * екрана показує український `ErrorScreen` замість сторінки React Router.
 */
export function createAppRoutes(modules: readonly AppModule[]): RouteObject[] {
  const routes = modules.flatMap((module): ModuleRoute[] => module.routes);
  const routesFor = (access: AccessLevel): ModuleRoute[] =>
    routes.filter((route): boolean => route.access === access);
  const pageRoutes = (page: PageId): ModuleRoute[] =>
    routes.filter((route): boolean => route.access === "member" && route.page === page);

  return [
    {
      Component: RootLayout,
      ErrorBoundary: ErrorScreen,
      children: [
        { index: true, element: <Navigate to={START_PATH} replace /> },
        { element: <AccessGate access="public" />, children: routesFor("public") },
        { element: <AccessGate access="signedIn" />, children: routesFor("signedIn") },
        {
          element: <AccessGate access="member" />,
          children: [
            {
              Component: AppLayout,
              children: [
                ...PAGE_IDS.map((page): RouteObject => ({
                  id: pageRouteId(page),
                  children: pageRoutes(page),
                })),
                { path: SETTINGS_PATH, element: <Navigate to={SETTINGS_START_PATH} replace /> },
                ...OLD_STOCK_SECTIONS.map((section): RouteObject => ({
                  path: `/${section}`,
                  element: <Navigate to={stockSectionPath(section)} replace />,
                })),
              ],
            },
          ],
        },
        { path: "*", element: <Navigate to={START_PATH} replace /> },
      ],
    },
  ];
}
