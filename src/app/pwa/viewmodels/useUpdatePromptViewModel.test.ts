import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { uk } from "../../../shared/i18n/uk.ts";
import { useUpdateStore } from "../stores/updateStore.ts";
import { useUpdatePromptViewModel } from "./useUpdatePromptViewModel.ts";

// Справжня реєстрація SW у тестах не потрібна: підміняємо шар api. Сам api не імпортуємо —
// viewmodel не залежить від api навіть у тестах (ADR-019), тож мок створюється у vi.hoisted.
const register = vi.hoisted(() =>
  vi.fn<(onNeedRefresh: () => void) => { activateUpdate: () => Promise<void> }>(),
);
vi.mock("../api/serviceWorkerApi.ts", () => ({ serviceWorkerApi: { register } }));

const activateUpdate = vi.fn<() => Promise<void>>();
let onNeedRefresh: (() => void) | undefined;

/** Імітує подію vite-plugin-pwa: нова версія завантажена й чекає. */
function announceNewVersion() {
  if (!onNeedRefresh) {
    throw new Error("service worker не зареєстровано");
  }
  act(onNeedRefresh);
}

function renderViewModel() {
  useUpdateStore.getState().register();
  return renderHook(() => useUpdatePromptViewModel());
}

beforeEach(() => {
  activateUpdate.mockResolvedValue(undefined);
  register.mockImplementation((callback) => {
    onNeedRefresh = callback;
    return { activateUpdate };
  });
});

afterEach(() => {
  useUpdateStore.setState(useUpdateStore.getInitialState(), true);
  onNeedRefresh = undefined;
  vi.clearAllMocks();
});

describe("useUpdatePromptViewModel", () => {
  it("поки нової версії немає, підказка прихована", () => {
    const { result } = renderViewModel();

    expect(register).toHaveBeenCalledTimes(1);
    expect(result.current.visible).toBe(false);
  });

  it("нова версія показує підказку з текстами з uk.ts і не оновлює сама", () => {
    const { result } = renderViewModel();

    announceNewVersion();

    expect(result.current).toMatchObject({
      visible: true,
      isUpdating: false,
      message: uk.update.available,
      updateLabel: uk.update.action,
      dismissLabel: uk.update.dismiss,
    });
    expect(activateUpdate).not.toHaveBeenCalled();
  });

  it("«Оновити» активує нову версію один раз і блокує кнопки", () => {
    const { result } = renderViewModel();
    announceNewVersion();

    act(result.current.onUpdate);
    act(result.current.onUpdate);

    expect(activateUpdate).toHaveBeenCalledTimes(1);
    expect(result.current).toMatchObject({
      visible: true,
      isUpdating: true,
      updateLabel: uk.update.updating,
    });
  });

  it("якщо активація не вдалася, підказка знову пропонує «Оновити»", async () => {
    activateUpdate.mockRejectedValue(new Error("no waiting service worker"));
    const { result } = renderViewModel();
    announceNewVersion();

    act(result.current.onUpdate);

    await waitFor(() => {
      expect(result.current.isUpdating).toBe(false);
    });
    expect(result.current.visible).toBe(true);
    expect(result.current.updateLabel).toBe(uk.update.action);
  });

  it("«Пізніше» ховає підказку, а наступна нова версія показує її знову", () => {
    const { result } = renderViewModel();
    announceNewVersion();

    act(result.current.onDismiss);
    expect(result.current.visible).toBe(false);
    expect(activateUpdate).not.toHaveBeenCalled();

    announceNewVersion();
    expect(result.current.visible).toBe(true);
  });
});
