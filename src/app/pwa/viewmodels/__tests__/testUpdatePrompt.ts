import { vi } from "vitest";
import { provide, ViewModelContainer } from "../../../../shared/viewmodel/ViewModelContainer.ts";
import { UpdateStore } from "../../stores/UpdateStore.ts";
import { UpdatePromptViewModel } from "../UpdatePromptViewModel.ts";

/**
 * Контейнер з `UpdatePromptViewModel` над store з підміненим api (ADR-028): компонент не
 * імпортує stores навіть у тесті. `available` — api уже повідомив про нову версію; активація
 * не завершується, тож після «Оновити» стан лишається `updating`.
 */
export function createTestUpdatePromptContainer(available: boolean) {
  const activateUpdate = vi.fn<() => Promise<void>>(() => new Promise(() => {}));
  let onNeedRefresh: (() => void) | undefined;
  const store = new UpdateStore({
    register: (callback) => {
      onNeedRefresh = callback;
      return { activateUpdate };
    },
  });
  store.register();
  if (available) {
    onNeedRefresh?.();
  }
  const container = new ViewModelContainer([
    provide(UpdatePromptViewModel, () => new UpdatePromptViewModel(store)),
  ]);
  return { container, activateUpdate };
}
