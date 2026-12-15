import { describe, expect, it } from "vitest";
import { getUpdatePromptView } from "./updatePromptLogic.ts";

describe("getUpdatePromptView", () => {
  it("без нової версії підказки немає", () => {
    expect(getUpdatePromptView("idle")).toEqual({ visible: false, isUpdating: false });
  });

  it("нова версія показує підказку", () => {
    expect(getUpdatePromptView("available")).toEqual({ visible: true, isUpdating: false });
  });

  it("відкладена підказка («Пізніше») не показується", () => {
    expect(getUpdatePromptView("dismissed")).toEqual({ visible: false, isUpdating: false });
  });

  it("під час оновлення підказка видима й позначена як «оновлюємо»", () => {
    expect(getUpdatePromptView("updating")).toEqual({ visible: true, isUpdating: true });
  });
});
