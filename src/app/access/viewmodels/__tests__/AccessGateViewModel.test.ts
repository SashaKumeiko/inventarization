import { afterEach, describe, expect, it, vi } from "vitest";
import { ONBOARDING_PATH } from "../../../../modules/household/index.ts";
import { uk } from "../../../../shared/i18n/uk.ts";
import { createFakeAppStores } from "../../../composition/__tests__/fakeAppStores.ts";
import { LOGIN_PATH, START_PATH } from "../../../paths.ts";
import type { AccessLevel } from "../../../registry/types.ts";
import type { GateDecision } from "../AccessGateViewModel.ts";
import { AccessGateViewModel } from "../AccessGateViewModel.ts";

const BASE = "https://app.example";

// Store без Firebase: api підмінений, стан входу повідомляє тест (ADR-028). Рішення залежить
// лише від аргументів decide, тож store спільний.
const { stores } = createFakeAppStores();

function createGate(access: AccessLevel, fake = stores): AccessGateViewModel {
  return new AccessGateViewModel(fake.auth, fake.household, fake.connectivity, access);
}

function decide(
  access: AccessLevel,
  status: "loading" | "signedIn" | "signedOut",
  path: string,
  hasHousehold = true,
): GateDecision {
  return createGate(access).decide({
    status,
    householdLoading: status !== "signedIn",
    hasHousehold,
    householdFailed: false,
    offline: false,
    location: new URL(path, BASE),
  });
}

describe("AccessGateViewModel", (): void => {
  it("знімок — стан входу з store і назва застосунку для splash", (): void => {
    const fake = createFakeAppStores();
    const vm = createGate("public", fake.stores);
    expect(vm.getSnapshot()).toMatchObject({
      status: "loading",
      texts: { splashTitle: uk.app.title },
    });

    fake.setSignedIn(false);

    expect(vm.getSnapshot()).toMatchObject({ status: "signedOut" });
  });

  it.each(["public", "signedIn", "member"] as const)(
    "поки сесія відновлюється — splash на маршруті %s",
    (access): void => {
      expect(decide(access, "loading", "/items")).toEqual({ kind: "splash" });
    },
  );

  it("гість бачить публічний маршрут", (): void => {
    expect(decide("public", "signedOut", LOGIN_PATH)).toEqual({ kind: "allow" });
  });

  it("гостя з екрана учасника веде на вхід із адресою повернення", (): void => {
    expect(decide("member", "signedOut", "/items/42?tab=all#top")).toEqual({
      kind: "redirect",
      to: `${LOGIN_PATH}?from=%2Fitems%2F42%3Ftab%3Dall%23top`,
    });
  });

  it("гостя з онбордингу теж веде на вхід", (): void => {
    expect(decide("signedIn", "signedOut", "/onboarding")).toEqual({
      kind: "redirect",
      to: `${LOGIN_PATH}?from=%2Fonboarding`,
    });
  });

  it("учасник бачить екрани учасника", (): void => {
    expect(decide("member", "signedIn", "/items")).toEqual({ kind: "allow" });
  });

  it("користувач без домогосподарства переходить на онбординг замість екранів учасника", (): void => {
    expect(decide("member", "signedIn", "/items", false)).toEqual({
      kind: "redirect",
      to: ONBOARDING_PATH,
    });
    expect(decide("signedIn", "signedIn", "/onboarding", false)).toEqual({ kind: "allow" });
  });

  it("після входу — повернення на сторінку, з якої перенаправили", (): void => {
    expect(
      decide("public", "signedIn", `${LOGIN_PATH}?from=%2Fitems%2F42%3Ftab%3Dall%23top`),
    ).toEqual({ kind: "redirect", to: "/items/42?tab=all#top" });
  });

  it("після входу без адреси повернення — стартова сторінка", (): void => {
    expect(decide("public", "signedIn", LOGIN_PATH)).toEqual({
      kind: "redirect",
      to: START_PATH,
    });
  });

  it.each(["https://evil.example", "//evil.example", "/\\evil.example", "/\t/evil.example"])(
    "адреса повернення на інший сайт ігнорується: %j",
    (from): void => {
      const search = new URLSearchParams({ from });

      expect(decide("public", "signedIn", `${LOGIN_PATH}?${search}`)).toEqual({
        kind: "redirect",
        to: START_PATH,
      });
    },
  );

  it("учасника з онбордингу веде на стартову сторінку", (): void => {
    expect(decide("signedIn", "signedIn", "/onboarding")).toEqual({
      kind: "redirect",
      to: START_PATH,
    });
  });

  describe("дані домогосподарства не завантажилися", (): void => {
    afterEach((): void => {
      vi.useRealTimers();
    });

    it("помилка завантаження — екран помилки; «Спробувати ще» підписується знову", (): void => {
      vi.spyOn(console, "error").mockImplementation((): void => {});
      const fake = createFakeAppStores();
      fake.setSignedIn(true);
      const vm = createGate("member", fake.stores);
      fake.failProfile({ code: "permission-denied", message: "users/u1" });

      const view = vm.getSnapshot();
      expect(view).toMatchObject({ householdFailed: true, offline: false });
      expect(JSON.stringify(view)).not.toContain("users/u1");
      expect(vm.decide({ ...view, location: new URL("/items", BASE) })).toEqual({
        kind: "loadError",
      });

      vm.retry();
      expect(vm.getSnapshot()).toMatchObject({ householdFailed: false, hasHousehold: true });
      vi.restoreAllMocks();
    });

    it("сервер мовчить: заставка, через 10 с — помилка, без мережі — «Немає з'єднання», відповідь дає доступ", (): void => {
      vi.useFakeTimers();
      const fake = createFakeAppStores();
      fake.setSignedIn(true);
      fake.notifyProfile(null, { fromCache: true });
      const vm = createGate("signedIn", fake.stores);
      const decideNow = (): GateDecision =>
        vm.decide({ ...vm.getSnapshot(), location: new URL(ONBOARDING_PATH, BASE) });

      expect(decideNow()).toEqual({ kind: "splash" });
      fake.setOnline(false);
      expect(decideNow()).toEqual({ kind: "offline" });

      fake.setOnline(true);
      vi.advanceTimersByTime(10_000);
      expect(decideNow()).toEqual({ kind: "loadError" });
      fake.setOnline(false);
      expect(decideNow()).toEqual({ kind: "offline" });

      fake.notifyProfile(null);
      expect(decideNow()).toEqual({ kind: "allow" });
    });

    it("«Вийти» з екрана помилки виходить з акаунта", async (): Promise<void> => {
      const signOut = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
      const fake = createFakeAppStores({ signOut });
      fake.setSignedIn(true);

      createGate("member", fake.stores).signOut();
      await Promise.resolve();

      expect(signOut).toHaveBeenCalledOnce();
    });
  });
});
