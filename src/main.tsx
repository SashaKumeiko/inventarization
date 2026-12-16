import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./shared/ui/styles/theme.css";
import "./shared/ui/styles/base.css";
import { App } from "./app/App.tsx";
import { useUpdateStore } from "./app/pwa/stores/updateStore.ts";
import { getFirebase } from "./shared/firebase/firebase.ts";

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Root element #root not found");
}

// Firebase: перевірка змінних середовища й підключення емуляторів під час старту (ADR-017).
// Без конфігу застосунок не працює, тож показуємо причину замість порожньої сторінки.
try {
  getFirebase();
} catch (error) {
  rootElement.textContent = error instanceof Error ? error.message : String(error);
  throw error;
}

// Service worker: офлайн-оболонка й підказка про нову версію (ADR-016).
useUpdateStore.getState().register();

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
