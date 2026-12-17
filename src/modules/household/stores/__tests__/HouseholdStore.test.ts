import { beforeEach, describe, expect, it, vi } from "vitest";
import { householdDocument, profileDocument } from "../../mappers/__tests__/documents.ts";
import { createTestHouseholdStore } from "./fakeHouseholdApi.ts";

describe("HouseholdStore", () => {
  let test: ReturnType<typeof createTestHouseholdStore>;

  beforeEach(() => {
    test = createTestHouseholdStore();
  });

  it("підписується на профіль і переходить до підписки на його домогосподарство", () => {
    test.store.start("u1");
    expect(test.store.state.getState()).toMatchObject({ uid: "u1", loading: true });

    test.notifyProfile(profileDocument);
    expect(test.store.state.getState()).toMatchObject({
      profile: { uid: "u1", householdId: "h1" },
      loading: true,
    });

    test.notifyHousehold(householdDocument);
    expect(test.store.state.getState()).toMatchObject({
      household: { id: "h1", name: "Наш дім", memberIds: ["u1"] },
      loading: false,
      loadError: null,
    });
  });

  it("відсутній профіль завершує завантаження без домогосподарства", () => {
    test.store.start("u1");
    test.notifyProfile(null);

    expect(test.store.state.getState()).toMatchObject({
      profile: null,
      household: null,
      loading: false,
      loadError: null,
    });
  });

  it("помилка схеми зберігається в стані, а reset відписується від обох документів", () => {
    test.store.start("u1");
    test.notifyProfile(profileDocument);
    test.notifyHousehold({ ...householdDocument, memberIds: null });

    expect(test.store.state.getState().loadError).toMatch(/households\/h1.*memberIds/);
    test.store.reset();

    expect(test.unsubscribeProfile).toHaveBeenCalledOnce();
    expect(test.unsubscribeHousehold).toHaveBeenCalledOnce();
    expect(test.store.state.getState()).toMatchObject({
      uid: null,
      household: null,
      loading: true,
    });
  });

  it("не відправляє дубльований запит і показує створення до завершення api", async () => {
    let finish: (() => void) | undefined;
    vi.mocked(test.api.createHouseholdBatch).mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    test.store.start("u1");
    test.notifyProfile(null);

    const first = test.store.createHousehold("Оля", "Наш дім");
    const second = test.store.createHousehold("Оля", "Наш дім");
    expect(test.store.state.getState().creating).toBe(true);
    expect(test.api.createHouseholdBatch).toHaveBeenCalledTimes(1);

    finish?.();
    await Promise.all([first, second]);

    expect(test.api.createHouseholdBatch).toHaveBeenCalledWith(
      "u1",
      "Оля",
      "Наш дім",
      expect.stringMatching(/^[A-HJ-NP-Z2-9]{8}$/),
    );
    expect(test.store.state.getState().creating).toBe(false);
  });
});
