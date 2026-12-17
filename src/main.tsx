import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./shared/ui/styles/theme.css";
import "./shared/ui/styles/base.css";
import { App } from "./app/App.tsx";
import { type AppComposition, createApp } from "./app/composition/app.ts";
import { getFirebase } from "./shared/firebase/firebase.ts";

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Root element #root not found");
}

// Firebase, stores, реєстр модулів, роутер і контейнер viewmodels — один раз на старті:
// перевірка змінних середовища й підключення емуляторів (ADR-017, ADR-027, ADR-028). Без
// конфігу застосунок не працює, тож показуємо причину замість порожньої сторінки.
let app: AppComposition;
try {
  app = createApp(getFirebase());
} catch (error) {
  rootElement.textContent = error instanceof Error ? error.message : String(error);
  throw error;
}

// Стан входу визначає рівень доступу до маршрутів, тож auth стартує тут, а не через реєстр
// (ADR-018). Поки сесія відновлюється, захист маршрутів показує splash.
app.stores.auth.start();

// Service worker: офлайн-оболонка й підказка про нову версію (ADR-016).
app.stores.update.register();

createRoot(rootElement).render(
  <StrictMode>
    <App router={app.router} container={app.container} />
  </StrictMode>,
);
