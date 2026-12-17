import type { RouterNavigateOptions, To } from "react-router";

/**
 * Навігація для viewmodels: `navigate` роутера `createBrowserRouter`, якого viewmodel отримує в
 * конструкторі замість хука `useNavigate` (ADR-028). Лише перехід за адресою: тест підміняє його
 * однією функцією без перевантажень роутера.
 */
export interface RouterNavigation {
  navigate: (to: To, options?: RouterNavigateOptions) => Promise<void>;
}
