import { describe, expect, it } from "vitest";
import { nextPriority } from "../nextPriority.ts";

describe("nextPriority", (): void => {
  it("перемикає необхідно ↔ бажано", (): void => {
    expect(nextPriority("necessary")).toBe("desirable");
    expect(nextPriority("desirable")).toBe("necessary");
  });
});
