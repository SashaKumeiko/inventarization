import { describe, expect, it } from "vitest";
import { findPage, pageRouteId } from "../pages.ts";

describe("findPage", (): void => {
  it("знаходить сторінку за маршрутом-сторінкою серед поточних маршрутів", (): void => {
    expect(findPage([{ id: "0" }, { id: pageRouteId("trip") }, { id: "0-1" }])).toBe("trip");
  });

  it("поза сторінками — null", (): void => {
    expect(findPage([{ id: "0" }, { id: "0-1" }])).toBeNull();
  });
});
