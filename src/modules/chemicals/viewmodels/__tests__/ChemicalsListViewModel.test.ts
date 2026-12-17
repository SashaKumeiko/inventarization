import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import { createTestChemicalsList, itemDocument } from "./testChemicalsList.ts";

describe("ChemicalsListViewModel", (): void => {
  let test: ReturnType<typeof createTestChemicalsList>;
  const names = (): string[] => test.vm.getSnapshot().rows.map((row): string => row.name);

  beforeEach((): void => {
    vi.useFakeTimers();
    vi.spyOn(console, "error").mockImplementation((): void => {});
    test = createTestChemicalsList();
  });

  afterEach((): void => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  describe("порядок і стовпці", (): void => {
    beforeEach((): void => {
      test.notify({
        i1: { ...itemDocument, name: "Ялинкове мило", category: "bathroom", status: "low" },
        i2: { ...itemDocument, name: "Порошок", category: "laundry", status: "ok" },
        i3: { ...itemDocument, name: "Їдкий засіб", category: "bathroom", status: "low" },
        i4: { ...itemDocument, name: "Губки", category: "kitchen", status: "urgent" },
        i5: { ...itemDocument, name: "Відбілювач", category: "laundry", status: "low" },
      });
    });

    it("типово — за статусом («терміново» зверху), далі за назвою за українською абеткою", (): void => {
      expect(names()).toEqual(["Губки", "Відбілювач", "Їдкий засіб", "Ялинкове мило", "Порошок"]);
      expect(test.vm.getSnapshot().rows[0]).toEqual({
        id: "i4",
        name: "Губки",
        status: "urgent",
        statusLabel: "Купити терміново",
        categoryLabel: "Кухня",
      });
    });

    it("за категорією — далі за статусом і назвою", (): void => {
      test.vm.changeSettings({ sortBy: "category" });

      expect(names()).toEqual(["Відбілювач", "Порошок", "Губки", "Їдкий засіб", "Ялинкове мило"]);
    });

    it("без стовпця категорії сортування — за статусом, а повернутий стовпець повертає вибір", (): void => {
      test.vm.changeSettings({ sortBy: "category" });
      test.vm.changeSettings({ showCategory: false });
      expect(test.vm.getSnapshot().settings).toEqual({ showCategory: false, sortBy: "status" });
      expect(names()[0]).toBe("Губки");

      test.vm.changeSettings({ showCategory: true });
      expect(test.vm.getSnapshot().settings.sortBy).toBe("category");
    });
  });

  describe("на місці таблиці", (): void => {
    it("порожній кеш з мережею — лоадер, підтверджено порожній список — порожній стан", (): void => {
      test.notify({}, true);
      expect(test.vm.getSnapshot().content).toBe("loading");

      test.notify({});
      expect(test.vm.getSnapshot().content).toBe("empty");
    });

    it("до першого знімка — лоадер і без мережі", (): void => {
      expect(test.vm.getSnapshot().content).toBe("loading");

      test.connectivity.setState({ online: false });
      expect(test.vm.getSnapshot().content).toBe("loading");
    });

    it("порожній кеш без мережі — пояснення, а не «порожньо», і без помилки очікування", (): void => {
      test.connectivity.setState({ online: false });
      test.notify({}, true);
      vi.advanceTimersByTime(10_000);

      expect(test.vm.getSnapshot()).toMatchObject({ content: "offline", loadError: null });
    });

    it("мережа зникає й повертається під час завантаження", (): void => {
      test.notify({}, true);
      test.connectivity.setState({ online: false });
      expect(test.vm.getSnapshot().content).toBe("offline");

      test.connectivity.setState({ online: true });
      expect(test.vm.getSnapshot().content).toBe("loading");

      test.notify({});
      test.connectivity.setState({ online: false });
      expect(test.vm.getSnapshot().content).toBe("empty");
    });

    it("сервер мовчить при наявній мережі — помилка замість лоадера", (): void => {
      vi.advanceTimersByTime(10_000);

      expect(test.vm.getSnapshot()).toMatchObject({
        content: null,
        loadError: uk.chemicals.loadFailed,
      });
    });
  });

  describe("додавання", (): void => {
    it("обрізає пробіли, порожню назву не зберігає", (): void => {
      expect(test.vm.add("  ", "laundry")).toBe(uk.chemicals.nameRequired);
      expect(test.add).not.toHaveBeenCalled();

      expect(test.vm.add(" Мило ", "bathroom")).toBeNull();
      expect(test.add.mock.calls[0]?.[1]).toMatchObject({ name: "Мило", category: "bathroom" });
    });

    it("довжину рахує в символах, як правила: 80 емодзі — можна, 81 літера — ні", (): void => {
      expect(test.vm.add("🧼".repeat(80), "bathroom")).toBeNull();
      expect(test.vm.add("а".repeat(81), "bathroom")).toBe(uk.chemicals.nameTooLong);
    });

    it("відмова сервера — помилка з назвою позиції", async (): Promise<void> => {
      test.add.mockRejectedValueOnce({ code: "permission-denied" });
      test.vm.add("Мило", "bathroom");
      await vi.advanceTimersByTimeAsync(0);

      expect(test.vm.getSnapshot().addError).toBe(uk.chemicals.addFailed("Мило"));
    });
  });
});
