import { vi, type Mock } from "vitest";
import { provide, ViewModelContainer } from "../../../../shared/viewmodel/ViewModelContainer.ts";
import { type ServiceWorkerControl, UpdateStore } from "../../stores/UpdateStore.ts";
import { UpdatePromptViewModel } from "../UpdatePromptViewModel.ts";

/**
 * Контейнер з `UpdatePromptViewModel` над store з підміненим api (ADR-028): компонент не
 * імпортує stores навіть у тесті. `available` — api уже повідомив про нову версію; активація
 * не завершується, тож після «Оновити» стан лишається `updating`.
 */
export function createTestUpdatePromptContainer(available: boolean): {
  container: ViewModelContainer;
  activateUpdate: Mock<() => Promise<void>>;
} {
  const activateUpdate = vi.fn<() => Promise<void>>(
    (): Promise<void> => new Promise((): void => {}),
  );
  let onNeedRefresh: (() => void) | undefined;
  const store = new UpdateStore({
    register: (callback): ServiceWorkerControl => {
      onNeedRefresh = callback;
      return { activateUpdate };
    },
  });
  store.register();
  if (available) {
    onNeedRefresh?.();
  }
  const container = new ViewModelContainer([
    provide(UpdatePromptViewModel, (): UpdatePromptViewModel => new UpdatePromptViewModel(store)),
  ]);
  return { container, activateUpdate };
}
