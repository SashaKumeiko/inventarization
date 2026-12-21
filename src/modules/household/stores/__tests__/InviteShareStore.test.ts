import { afterEach, describe, expect, it, vi } from "vitest";
import { createTestInviteShareStore } from "./fakeShareApi.ts";

const denied = new DOMException("Denied", "NotAllowedError");

afterEach((): void => {
  vi.restoreAllMocks();
});

describe("InviteShareStore", (): void => {
  it("copy: успіх — copied", async (): Promise<void> => {
    const { store, copyText } = createTestInviteShareStore(true);

    await store.copy("ABCD2345");

    expect(copyText).toHaveBeenCalledExactlyOnceWith("ABCD2345");
    expect(store.state.getState().result).toBe("copied");
  });

  it("copy: невдале копіювання — copyFailed", async (): Promise<void> => {
    vi.spyOn(console, "error").mockImplementation((): void => {});
    const { store, copyText } = createTestInviteShareStore(true);
    copyText.mockRejectedValue(denied);

    await store.copy("ABCD2345");

    expect(store.state.getState().result).toBe("copyFailed");
  });

  it("share: без меню й без копіювання — shareFailed", async (): Promise<void> => {
    vi.spyOn(console, "error").mockImplementation((): void => {});
    const { store, copyText } = createTestInviteShareStore(false);
    copyText.mockRejectedValue(denied);

    await store.share("Текст", "ABCD2345");

    expect(store.state.getState().result).toBe("shareFailed");
  });

  it("copy спершу прибирає попередній підсумок", async (): Promise<void> => {
    const { store, copyText } = createTestInviteShareStore(true);
    copyText.mockRejectedValueOnce(denied);
    vi.spyOn(console, "error").mockImplementation((): void => {});
    await store.copy("ABCD2345");
    copyText.mockReturnValue(new Promise<void>((): void => {}));

    void store.copy("ABCD2345");

    expect(store.state.getState().result).toBeNull();
  });

  it("share спершу прибирає попередній підсумок", async (): Promise<void> => {
    const { store, share } = createTestInviteShareStore(true);
    await store.copy("ABCD2345");
    share.mockReturnValue(new Promise<void>((): void => {}));

    void store.share("Текст", "ABCD2345");

    expect(store.state.getState().result).toBeNull();
  });
});
