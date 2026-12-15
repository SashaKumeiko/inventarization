import type { RouteObject } from "react-router";
import type { AppModule } from "./types.ts";

function routeKey(route: RouteObject): string | undefined {
  if (route.index) {
    return "/";
  }
  return route.path === undefined ? undefined : `/${route.path.replace(/^\/+/, "")}`;
}

/**
 * Маршрути всіх модулів у порядку реєстрації — дочірні маршрути загального макета.
 * Повтор шляху верхнього рівня між модулями — помилка конфігурації реєстру.
 */
export function collectRoutes(modules: readonly AppModule[]): RouteObject[] {
  const seen = new Set<string>();
  for (const module of modules) {
    for (const route of module.routes) {
      const key = routeKey(route);
      if (key === undefined) {
        continue;
      }
      if (seen.has(key)) {
        throw new Error(`Duplicate route "${key}" in module "${module.id}"`);
      }
      seen.add(key);
    }
  }
  return modules.flatMap((module) => module.routes);
}
