import { describe, expect, it } from "vitest";
import { resetModules, startModules } from "../lifecycle.ts";
import type { AppModule } from "../types.ts";

function recordingModules(calls: string[]): AppModule[] {
  return ["a", "b", "c"].map((id) => ({
    id,
    routes: [],
    start: ({ householdId }) => calls.push(`start ${id} ${householdId}`),
    reset: () => calls.push(`reset ${id}`),
  }));
}

describe("життєвий цикл модулів", () => {
  it("start — у порядку реєстрації, з householdId", () => {
    const calls: string[] = [];
    startModules(recordingModules(calls), { householdId: "h1" });

    expect(calls).toEqual(["start a h1", "start b h1", "start c h1"]);
  });

  it("reset — у зворотному порядку", () => {
    const calls: string[] = [];
    resetModules(recordingModules(calls));

    expect(calls).toEqual(["reset c", "reset b", "reset a"]);
  });
});
