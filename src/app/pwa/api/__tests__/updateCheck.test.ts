import { describe, expect, it } from "vitest";
import { shouldCheckForUpdate, UPDATE_CHECK_INTERVAL_MS } from "../updateCheck.ts";

const lastCheckAt = 1_000_000;
const hourLater = lastCheckAt + UPDATE_CHECK_INTERVAL_MS;

describe("shouldCheckForUpdate", (): void => {
  it("перевіряє, коли застосунок знову на екрані через годину після останньої перевірки", (): void => {
    expect(shouldCheckForUpdate({ visible: true, online: true, lastCheckAt, now: hourLater })).toBe(
      true,
    );
  });

  it("не перевіряє частіше ніж раз на годину", (): void => {
    expect(
      shouldCheckForUpdate({ visible: true, online: true, lastCheckAt, now: hourLater - 1 }),
    ).toBe(false);
  });

  it("не перевіряє, коли застосунок іде у фон", (): void => {
    expect(
      shouldCheckForUpdate({ visible: false, online: true, lastCheckAt, now: hourLater }),
    ).toBe(false);
  });

  it("не перевіряє без мережі", (): void => {
    expect(
      shouldCheckForUpdate({ visible: true, online: false, lastCheckAt, now: hourLater }),
    ).toBe(false);
  });
});
