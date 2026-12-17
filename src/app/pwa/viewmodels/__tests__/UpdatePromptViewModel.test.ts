import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import { type ServiceWorkerControl, UpdateStore } from "../../stores/UpdateStore.ts";
import { UpdatePromptViewModel } from "../UpdatePromptViewModel.ts";

// Без React і справжньої реєстрації SW: store отримує підмінений api (ADR-027, ADR-028).
const register = vi.fn<(onNeedRefresh: () => void) => ServiceWorkerControl>();
const activateUpdate = vi.fn<() => Promise<void>>();
let onNeedRefresh: (() => void) | undefined;
let store: UpdateStore;
let vm: UpdatePromptViewModel;

/** Імітує подію vite-plugin-pwa: нова версія завантажена й чекає. */
function announceNewVersion(): void {
  if (!onNeedRefresh) {
    throw new Error("service worker не зареєстровано");
  }
  onNeedRefresh();
}

beforeEach((): void => {
  activateUpdate.mockResolvedValue(undefined);
  register.mockImplementation((callback): ServiceWorkerControl => {
    onNeedRefresh = callback;
    return { activateUpdate };
  });
  store = new UpdateStore({ register });
  store.register();
  vm = new UpdatePromptViewModel(store);
});

afterEach((): void => {
  onNeedRefresh = undefined;
  vi.clearAllMocks();
});

describe("UpdatePromptViewModel", (): void => {
  it("поки нової версії немає, підказка прихована", (): void => {
    expect(register).toHaveBeenCalledTimes(1);
    expect(vm.getSnapshot().visible).toBe(false);
  });

  it("нова версія показує підказку з текстами з uk.ts і не оновлює сама", (): void => {
    announceNewVersion();

    expect(vm.getSnapshot()).toStrictEqual({
      visible: true,
      isUpdating: false,
      message: uk.update.available,
      updateLabel: uk.update.action,
      dismissLabel: uk.update.dismiss,
    });
    expect(activateUpdate).not.toHaveBeenCalled();
  });

  it("«Оновити» активує нову версію один раз і блокує кнопки", (): void => {
    announceNewVersion();

    vm.applyUpdate();
    vm.applyUpdate();

    expect(activateUpdate).toHaveBeenCalledTimes(1);
    expect(vm.getSnapshot()).toMatchObject({
      visible: true,
      isUpdating: true,
      updateLabel: uk.update.updating,
    });
  });

  it("якщо активація не вдалася, підказка знову пропонує «Оновити»", async (): Promise<void> => {
    activateUpdate.mockRejectedValue(new Error("no waiting service worker"));
    announceNewVersion();

    vm.applyUpdate();

    await vi.waitFor((): void => {
      expect(vm.getSnapshot().isUpdating).toBe(false);
    });
    expect(vm.getSnapshot()).toMatchObject({ visible: true, updateLabel: uk.update.action });
  });

  it("«Пізніше» ховає підказку, а наступна нова версія показує її знову", (): void => {
    announceNewVersion();

    vm.dismiss();
    expect(vm.getSnapshot().visible).toBe(false);
    expect(activateUpdate).not.toHaveBeenCalled();

    announceNewVersion();
    expect(vm.getSnapshot().visible).toBe(true);
  });
});
