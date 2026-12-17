import { describe, expect, it } from "vitest";
import { ConnectivityStore } from "../ConnectivityStore.ts";

describe("ConnectivityStore", (): void => {
  it("бере початковий стан з api і стежить за подіями мережі", (): void => {
    let notify: ((online: boolean) => void) | undefined;
    const store = new ConnectivityStore({
      isOnline: (): boolean => false,
      subscribe: (onChange): (() => void) => {
        notify = onChange;
        return (): void => {};
      },
    });

    store.start();
    expect(store.state.getState().online).toBe(false);

    notify?.(true);
    expect(store.state.getState().online).toBe(true);
  });
});
