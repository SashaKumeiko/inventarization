import { describe, expect, it } from "vitest";
import { nextStatus } from "../nextStatus.ts";

describe("nextStatus", (): void => {
  it("іде по колу: є → мало → немає → є", (): void => {
    expect(nextStatus("ok")).toBe("low");
    expect(nextStatus("low")).toBe("urgent");
    expect(nextStatus("urgent")).toBe("ok");
  });
});
