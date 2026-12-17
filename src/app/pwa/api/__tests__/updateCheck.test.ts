import { describe, expect, it } from "vitest";
import { shouldCheckForUpdate, UPDATE_CHECK_INTERVAL_MS } from "../updateCheck.ts";

const lastCheckAt = 1_000_000;
const hourLater = lastCheckAt + UPDATE_CHECK_INTERVAL_MS;

describe("shouldCheckForUpdate", () => {
  it("перевіряє, коли застосунок знову на екрані через годину після останньої перевірки", () => {
    expect(shouldCheckForUpdate({ visible: true, online: true, lastCheckAt, now: hourLater })).toBe(
      true,
    );
  });

  it("не перевіряє частіше ніж раз на годину", () => {
    expect(
      shouldCheckForUpdate({ visible: true, online: true, lastCheckAt, now: hourLater - 1 }),
    ).toBe(false);
  });

  it("не перевіряє, коли застосунок іде у фон", () => {
    expect(
      shouldCheckForUpdate({ visible: false, online: true, lastCheckAt, now: hourLater }),
    ).toBe(false);
  });

  it("не перевіряє без мережі", () => {
    expect(
      shouldCheckForUpdate({ visible: true, online: false, lastCheckAt, now: hourLater }),
    ).toBe(false);
  });
});
