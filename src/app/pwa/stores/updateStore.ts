import { create } from "zustand";
import { serviceWorkerApi, type ServiceWorkerControl } from "../api/serviceWorkerApi.ts";

/**
 * `idle` — оновлень немає; `available` — нова версія чекає; `dismissed` — користувач відклав
 * оновлення («Пізніше»), наступна нова версія знову дасть `available`; `updating` — користувач
 * натиснув «Оновити».
 */
export type UpdateStatus = "idle" | "available" | "dismissed" | "updating";

interface UpdateState {
  status: UpdateStatus;
  control: ServiceWorkerControl | null;
  /** Реєструє service worker. Викликається один раз із `main.tsx`, поза React. */
  register: () => void;
  applyUpdate: () => Promise<void>;
  dismiss: () => void;
}

export const useUpdateStore = create<UpdateState>()((set, get) => ({
  status: "idle",
  control: null,

  register: () => {
    const control = serviceWorkerApi.register(() => {
      set({ status: "available" });
    });
    set({ control });
  },

  applyUpdate: async () => {
    const { control, status } = get();
    if (!control || status !== "available") {
      return;
    }
    set({ status: "updating" });
    try {
      // Після активації нової версії сторінка перезавантажиться сама, тож стан лишається `updating`.
      await control.activateUpdate();
    } catch {
      set({ status: "available" });
    }
  },

  dismiss: () => {
    set({ status: "dismissed" });
  },
}));
