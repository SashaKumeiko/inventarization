import { describe, expect, it } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import { createFakeAppStores } from "../../../composition/__tests__/fakeAppStores.ts";
import { LOGIN_PATH, START_PATH } from "../../../paths.ts";
import type { AccessLevel } from "../../../registry/types.ts";
import { AccessGateViewModel } from "../AccessGateViewModel.ts";

const BASE = "https://app.example";

// Store без Firebase: api підмінений, стан входу повідомляє тест (ADR-028). Рішення залежить
// лише від аргументів decide, тож store спільний.
const { stores } = createFakeAppStores();

function decide(
  access: AccessLevel,
  status: "loading" | "signedIn" | "signedOut",
  path: string,
  hasHousehold = true,
) {
  return new AccessGateViewModel(stores.auth, stores.household, access).decide({
    status,
    householdLoading: status !== "signedIn",
    hasHousehold,
    householdError: null,
    location: new URL(path, BASE),
  });
}

describe("AccessGateViewModel", () => {
  it("знімок — стан входу з store і назва застосунку для splash", () => {
    const fake = createFakeAppStores();
    const vm = new AccessGateViewModel(fake.stores.auth, fake.stores.household, "public");
    expect(vm.getSnapshot()).toMatchObject({ status: "loading", splashTitle: uk.app.title });

    fake.setSignedIn(false);

    expect(vm.getSnapshot()).toMatchObject({ status: "signedOut", splashTitle: uk.app.title });
  });

  it.each(["public", "signedIn", "member"] as const)(
    "поки сесія відновлюється — splash на маршруті %s",
    (access) => {
      expect(decide(access, "loading", "/items")).toEqual({ kind: "splash" });
    },
  );

  it("гість бачить публічний маршрут", () => {
    expect(decide("public", "signedOut", LOGIN_PATH)).toEqual({ kind: "allow" });
  });

  it("гостя з екрана учасника веде на вхід із адресою повернення", () => {
    expect(decide("member", "signedOut", "/items/42?tab=all#top")).toEqual({
      kind: "redirect",
      to: `${LOGIN_PATH}?from=%2Fitems%2F42%3Ftab%3Dall%23top`,
    });
  });

  it("гостя з онбордингу теж веде на вхід", () => {
    expect(decide("signedIn", "signedOut", "/onboarding")).toEqual({
      kind: "redirect",
      to: `${LOGIN_PATH}?from=%2Fonboarding`,
    });
  });

  it("учасник бачить екрани учасника", () => {
    expect(decide("member", "signedIn", "/items")).toEqual({ kind: "allow" });
  });

  it("користувач без домогосподарства переходить на онбординг замість екранів учасника", () => {
    expect(decide("member", "signedIn", "/items", false)).toEqual({
      kind: "redirect",
      to: "/onboarding",
    });
    expect(decide("signedIn", "signedIn", "/onboarding", false)).toEqual({ kind: "allow" });
  });

  it("після входу — повернення на сторінку, з якої перенаправили", () => {
    expect(
      decide("public", "signedIn", `${LOGIN_PATH}?from=%2Fitems%2F42%3Ftab%3Dall%23top`),
    ).toEqual({ kind: "redirect", to: "/items/42?tab=all#top" });
  });

  it("після входу без адреси повернення — стартова сторінка", () => {
    expect(decide("public", "signedIn", LOGIN_PATH)).toEqual({
      kind: "redirect",
      to: START_PATH,
    });
  });

  it.each(["https://evil.example", "//evil.example", "/\\evil.example", "/\t/evil.example"])(
    "адреса повернення на інший сайт ігнорується: %j",
    (from) => {
      const search = new URLSearchParams({ from });

      expect(decide("public", "signedIn", `${LOGIN_PATH}?${search}`)).toEqual({
        kind: "redirect",
        to: START_PATH,
      });
    },
  );

  it("учасника з онбордингу веде на стартову сторінку", () => {
    expect(decide("signedIn", "signedIn", "/onboarding")).toEqual({
      kind: "redirect",
      to: START_PATH,
    });
  });
});
