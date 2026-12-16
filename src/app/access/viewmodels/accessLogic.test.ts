import { describe, expect, it } from "vitest";
import { LOGIN_PATH, START_PATH } from "../../paths.ts";
import { decideAccess } from "./accessLogic.ts";

const BASE = "https://app.example";

describe("decideAccess", () => {
  it.each(["public", "signedIn", "member"] as const)(
    "поки сесія відновлюється — splash на маршруті %s",
    (routeAccess) => {
      expect(
        decideAccess({ status: "loading", routeAccess, location: new URL("/items", BASE) }),
      ).toEqual({ kind: "splash" });
    },
  );

  it("гість бачить публічний маршрут", () => {
    expect(
      decideAccess({
        status: "signedOut",
        routeAccess: "public",
        location: new URL(LOGIN_PATH, BASE),
      }),
    ).toEqual({ kind: "allow" });
  });

  it("гостя з екрана учасника веде на вхід із адресою повернення", () => {
    expect(
      decideAccess({
        status: "signedOut",
        routeAccess: "member",
        location: new URL("/items/42?tab=all#top", BASE),
      }),
    ).toEqual({ kind: "redirect", to: `${LOGIN_PATH}?from=%2Fitems%2F42%3Ftab%3Dall%23top` });
  });

  it("гостя з онбордингу теж веде на вхід", () => {
    expect(
      decideAccess({
        status: "signedOut",
        routeAccess: "signedIn",
        location: new URL("/onboarding", BASE),
      }),
    ).toEqual({ kind: "redirect", to: `${LOGIN_PATH}?from=%2Fonboarding` });
  });

  it("до HOUSE-02 той, хто увійшов, — учасник: бачить екрани учасника", () => {
    expect(
      decideAccess({
        status: "signedIn",
        routeAccess: "member",
        location: new URL("/items", BASE),
      }),
    ).toEqual({ kind: "allow" });
  });

  it("після входу — повернення на сторінку, з якої перенаправили", () => {
    expect(
      decideAccess({
        status: "signedIn",
        routeAccess: "public",
        location: new URL(`${LOGIN_PATH}?from=%2Fitems%2F42%3Ftab%3Dall%23top`, BASE),
      }),
    ).toEqual({ kind: "redirect", to: "/items/42?tab=all#top" });
  });

  it("після входу без адреси повернення — стартова сторінка", () => {
    expect(
      decideAccess({
        status: "signedIn",
        routeAccess: "public",
        location: new URL(LOGIN_PATH, BASE),
      }),
    ).toEqual({ kind: "redirect", to: START_PATH });
  });

  it.each(["https://evil.example", "//evil.example", "/\\evil.example", "/\t/evil.example"])(
    "адреса повернення на інший сайт ігнорується: %j",
    (from) => {
      const search = new URLSearchParams({ from });

      expect(
        decideAccess({
          status: "signedIn",
          routeAccess: "public",
          location: new URL(`${LOGIN_PATH}?${search}`, BASE),
        }),
      ).toEqual({ kind: "redirect", to: START_PATH });
    },
  );

  it("учасника з онбордингу веде на стартову сторінку", () => {
    expect(
      decideAccess({
        status: "signedIn",
        routeAccess: "signedIn",
        location: new URL("/onboarding", BASE),
      }),
    ).toEqual({ kind: "redirect", to: START_PATH });
  });
});
