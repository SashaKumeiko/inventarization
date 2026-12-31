import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ADD_SERVER_TIMEOUT_MS } from "../../../../shared/consts/timeouts.ts";
import { uk } from "../../../../shared/i18n/uk.ts";
import { BelongingsSectionViewModel } from "../BelongingsSectionViewModel.ts";
import {
  belongingDocument,
  createTestBelongingsSection,
  hideCategory,
  OWN_CATEGORY_ID,
  OWN_SECTION_ID,
  ownSection,
} from "./testBelongingsSection.ts";

/** Запис, на який сервер ще не відповів: тест сам викликає `resolve`. */
function pendingWrite(): { promise: Promise<undefined>; resolve: () => void } {
  let resolve: ((value: undefined) => void) | undefined;
  const promise = new Promise<undefined>((done): void => {
    resolve = done;
  });
  return { promise, resolve: (): void => resolve?.(undefined) };
}

describe("BelongingsSectionViewModel: додавання, картка й видалення (BEL-03)", (): void => {
  let test: ReturnType<typeof createTestBelongingsSection>;
  let vm: BelongingsSectionViewModel;

  /** Відкрита картка документа з такою категорією в базі. */
  const open = (category: string): void => {
    test.notify({
      d1: { ...belongingDocument, name: "Паспорт", module: "documents", category },
    });
    vm.openItem("d1");
  };

  beforeEach((): void => {
    vi.useFakeTimers();
    vi.spyOn(console, "error").mockImplementation((): void => {});
    test = createTestBelongingsSection();
    vm = test.createViewModel("documents");
  });

  afterEach((): void => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  describe("категорії розділу", (): void => {
    it("форма пропонує лише категорії свого розділу, перша — типова", (): void => {
      expect(vm.getSnapshot()).toMatchObject({
        defaultCategory: "identity",
        categories: [
          { value: "identity", label: uk.categories.belongings.identity },
          { value: "insurance", label: uk.categories.belongings.insurance },
          { value: "tickets", label: uk.categories.belongings.tickets },
          { value: "cards", label: uk.categories.belongings.cards },
          { value: "other", label: uk.categories.belongings.other },
        ],
      });
      expect(
        test
          .createViewModel("electronics")
          .getSnapshot()
          .categories.map(({ value }): string => value),
      ).toEqual(["chargers", "gadgets", "other"]);
    });

    it("категорію чужого розділу не додає", async (): Promise<void> => {
      await expect(vm.add({ name: "Паспорт", category: "shoes" })).resolves.toBe(
        uk.belongings.addFailed("Паспорт"),
      );
      expect(test.add).not.toHaveBeenCalled();
    });
  });

  describe("додавання", (): void => {
    it("пише назву без пробілів, розділ і категорію; сервер підтвердив — «Додано»", async (): Promise<void> => {
      await expect(vm.add({ name: "  Паспорт Олі ", category: "identity" })).resolves.toBeNull();

      expect(test.add).toHaveBeenCalledWith("h1", {
        name: "Паспорт Олі",
        module: "documents",
        category: "identity",
        updatedBy: "u1",
      });
      expect(vm.getSnapshot()).toMatchObject({
        adding: false,
        addSuccess: uk.belongings.addSucceeded("Паспорт Олі"),
        addError: null,
      });

      vm.clearAddFeedback();
      expect(vm.getSnapshot().addSuccess).toBeNull();
    });

    it("перевіряє назву спільними правилами: порожня й задовга не пишуться", async (): Promise<void> => {
      await expect(vm.add({ name: "  ", category: "identity" })).resolves.toBe(
        uk.belongings.nameRequired,
      );
      await expect(vm.add({ name: "а".repeat(81), category: "identity" })).resolves.toBe(
        uk.belongings.nameTooLong,
      );
      expect(test.add).not.toHaveBeenCalled();
    });

    it("без мережі — одразу «збережеться, коли з'явиться мережа»", async (): Promise<void> => {
      test.add.mockReturnValue(pendingWrite().promise);
      test.connectivity.setState({ online: false });

      await expect(vm.add({ name: "Квитки", category: "tickets" })).resolves.toBeNull();

      expect(test.add).toHaveBeenCalledOnce();
      expect(vm.getSnapshot()).toMatchObject({
        adding: false,
        addSuccess: uk.belongings.addQueued("Квитки"),
      });
    });

    it("сервер довго не відповідає — «синхронізується», потім «Додано»", async (): Promise<void> => {
      const write = pendingWrite();
      test.add.mockReturnValue(write.promise);

      const added = vm.add({ name: "Квитки", category: "tickets" });
      expect(vm.getSnapshot().adding).toBe(true);
      await vi.advanceTimersByTimeAsync(ADD_SERVER_TIMEOUT_MS);

      await expect(added).resolves.toBeNull();
      expect(vm.getSnapshot()).toMatchObject({
        adding: false,
        addSuccess: uk.belongings.addSyncing("Квитки"),
      });

      write.resolve();
      await vi.advanceTimersByTimeAsync(0);
      expect(vm.getSnapshot().addSuccess).toBe(uk.belongings.addSucceeded("Квитки"));
    });

    it("сервер відмовив — помилка з назвою, без підтвердження", async (): Promise<void> => {
      test.add.mockRejectedValue(new Error("permission-denied"));

      await expect(vm.add({ name: "Квитки", category: "tickets" })).resolves.toBe(
        uk.belongings.addFailed("Квитки"),
      );

      expect(vm.getSnapshot()).toMatchObject({
        adding: false,
        addSuccess: null,
        addError: uk.belongings.addFailed("Квитки"),
      });
    });
  });

  describe("картка", (): void => {
    beforeEach((): void => {
      test.notify({
        d1: { ...belongingDocument, name: "Паспорт", module: "documents", category: "identity" },
      });
      vm.openItem("d1");
    });

    it("показує назву й категорію речі", (): void => {
      expect(vm.getSnapshot().editor).toEqual({
        id: "d1",
        name: "Паспорт",
        category: "identity",
        confirmingDelete: false,
        deleteQuestion: uk.belongings.deleteQuestion("Паспорт"),
      });
    });

    it("пише лише змінені поля й закривається", (): void => {
      expect(vm.saveItem({ name: " Паспорт Олі ", category: "identity" })).toBeNull();

      expect(test.updateItem).toHaveBeenCalledWith("h1", "d1", { name: "Паспорт Олі" }, "u1");
      expect(vm.getSnapshot().editor).toBeNull();

      vm.openItem("d1");
      vm.saveItem({ name: "Паспорт", category: "cards" });
      expect(test.updateItem).toHaveBeenLastCalledWith("h1", "d1", { category: "cards" }, "u1");
    });

    it("порівнює з тим, що було під час відкриття, а не з чужою зміною", (): void => {
      test.notify({
        d1: { ...belongingDocument, name: "Паспорт", module: "documents", category: "tickets" },
      });

      vm.saveItem({ name: "Закордонний паспорт", category: "identity" });

      expect(test.updateItem).toHaveBeenCalledWith(
        "h1",
        "d1",
        { name: "Закордонний паспорт" },
        "u1",
      );
    });

    it("без змін нічого не пише; категорію чужого розділу ігнорує", (): void => {
      vm.saveItem({ name: "Паспорт", category: "identity" });
      vm.openItem("d1");
      vm.saveItem({ name: "Паспорт", category: "shoes" });

      expect(test.updateItem).not.toHaveBeenCalled();
    });

    it("порожня назва — помилка, картка лишається відкритою", (): void => {
      expect(vm.saveItem({ name: " ", category: "identity" })).toBe(uk.belongings.nameRequired);

      expect(test.updateItem).not.toHaveBeenCalled();
      expect(vm.getSnapshot().editor?.id).toBe("d1");
    });

    it("відмова сервера — повідомлення над таблицею", async (): Promise<void> => {
      test.updateItem.mockRejectedValue(new Error("permission-denied"));

      vm.saveItem({ name: "Паспорт Олі", category: "identity" });
      await vi.advanceTimersByTimeAsync(0);

      expect(vm.getSnapshot().editError).toBe(uk.belongings.editFailed);
    });

    it("річ видалив інший учасник — картка закривається", (): void => {
      test.notify({});

      expect(vm.getSnapshot().editor).toBeNull();
    });
  });

  describe("категорії з каталогу (ADR-039)", (): void => {
    it("приховану категорію форма не пропонує й не записує", async (): Promise<void> => {
      test.setSections(hideCategory("documents", "identity"));

      expect(vm.getSnapshot().defaultCategory).toBe("insurance");
      expect(vm.getSnapshot().categories.map(({ value }): string => value)).toEqual([
        "insurance",
        "tickets",
        "cards",
        "other",
      ]);
      await vm.add({ name: "Паспорт", category: "identity" });
      expect(test.add).not.toHaveBeenCalled();
    });

    it("невідома категорія: картка показує «Інше», а зміна назви не пише категорії", (): void => {
      open("unknown");
      expect(vm.getSnapshot().editor?.category).toBe("other");

      vm.saveItem({ name: "Паспорт Олі", category: "other" });

      expect(test.updateItem).toHaveBeenCalledExactlyOnceWith(
        "h1",
        "d1",
        { name: "Паспорт Олі" },
        "u1",
      );
    });

    it("вибрана замість невідомої категорія записується", (): void => {
      open("unknown");

      vm.saveItem({ name: "Паспорт", category: "cards" });

      expect(test.updateItem).toHaveBeenCalledExactlyOnceWith(
        "h1",
        "d1",
        { category: "cards" },
        "u1",
      );
    });

    it("категорію видалили, поки картка відкрита: показано «Інше», зміна назви її не пише", (): void => {
      open("cards");
      test.setSections(hideCategory("documents", "cards"));
      expect(vm.getSnapshot().editor?.category).toBe("other");

      vm.saveItem({ name: "Паспорт Олі", category: "other" });

      expect(test.updateItem).toHaveBeenCalledExactlyOnceWith(
        "h1",
        "d1",
        { name: "Паспорт Олі" },
        "u1",
      );
    });

    it("річ власного розділу додається, змінюється й видаляється", async (): Promise<void> => {
      test.setSections((sections): typeof sections => [...sections, ownSection]);
      vm = test.createViewModel(OWN_SECTION_ID);

      await expect(vm.add({ name: "Колобок", category: OWN_CATEGORY_ID })).resolves.toBeNull();
      expect(test.add).toHaveBeenCalledWith("h1", {
        name: "Колобок",
        module: OWN_SECTION_ID,
        category: OWN_CATEGORY_ID,
        updatedBy: "u1",
      });

      test.notify({
        b1: {
          ...belongingDocument,
          name: "Колобок",
          module: OWN_SECTION_ID,
          category: OWN_CATEGORY_ID,
        },
      });
      vm.openItem("b1");
      vm.saveItem({ name: "Колобок", category: "other" });
      expect(test.updateItem).toHaveBeenCalledWith("h1", "b1", { category: "other" }, "u1");

      vm.openItem("b1");
      vm.requestDelete();
      vm.deleteItem();
      expect(test.deleteItem).toHaveBeenCalledWith("h1", "b1");
    });
  });

  describe("видалення", (): void => {
    beforeEach((): void => {
      test.notify({
        d1: { ...belongingDocument, name: "Паспорт", module: "documents", category: "identity" },
      });
      vm.openItem("d1");
    });

    it("без підтвердження не видаляє", (): void => {
      vm.deleteItem();

      expect(test.deleteItem).not.toHaveBeenCalled();
      expect(vm.getSnapshot().editor?.confirmingDelete).toBe(false);
    });

    it("кошик питає підтвердження; «Скасувати» повертає до полів", (): void => {
      vm.requestDelete();
      expect(vm.getSnapshot().editor?.confirmingDelete).toBe(true);

      vm.cancelDelete();
      expect(vm.getSnapshot().editor?.confirmingDelete).toBe(false);
      expect(test.deleteItem).not.toHaveBeenCalled();
    });

    it("підтверджене видалення видаляє річ і закриває картку", (): void => {
      vm.requestDelete();
      vm.deleteItem();

      expect(test.deleteItem).toHaveBeenCalledWith("h1", "d1");
      expect(vm.getSnapshot().editor).toBeNull();
    });

    it("нова картка знову питає підтвердження", (): void => {
      vm.requestDelete();
      vm.closeItem();
      vm.openItem("d1");

      expect(vm.getSnapshot().editor?.confirmingDelete).toBe(false);
    });
  });
});
