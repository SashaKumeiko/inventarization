import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import { Column } from "../../../../shared/consts/tableSort.ts";
import { PRIORITY_DESIRABLE, PRIORITY_NECESSARY } from "../../../../shared/consts/priority.ts";
import type { ItemEditorInput } from "../../../../shared/types/itemChanges.ts";
import type { ChemicalCategory } from "../../types/categories.ts";
import type { ChemicalsListView } from "../ChemicalsListViewModel.ts";
import { createTestChemicalsList, itemDocument } from "./testChemicalsList.ts";

/** Поля форми додавання: статус «є», «необхідно», кількість порожня. */
function newItem(name: string, category: ChemicalCategory): ItemEditorInput<ChemicalCategory> {
  return { name, category, status: "ok", priority: "necessary", quantity: "" };
}

describe("ChemicalsListViewModel", (): void => {
  let test: ReturnType<typeof createTestChemicalsList>;
  const names = (): string[] => test.vm.getSnapshot().rows.map((row): string => row.name);
  const search = (): ChemicalsListView["search"] => test.vm.getSnapshot().search;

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

  it("сортує за пріоритетом в обох напрямках", (): void => {
    test.notify({
      i1: { ...itemDocument, name: "Мило", priority: PRIORITY_DESIRABLE },
      i2: { ...itemDocument, name: "Порошок", priority: PRIORITY_NECESSARY },
    });
    test.vm.togglePriorityColumn();
    test.vm.sortBy(Column.Priority);
    expect(names()).toEqual(["Порошок", "Мило"]);
    test.vm.sortBy(Column.Priority);
    expect(names()).toEqual(["Мило", "Порошок"]);
    test.vm.togglePriorityColumn();
    expect(test.vm.getSnapshot().settings.sortBy).toBe(Column.Status);
  });

  it("відкриває картку, перевіряє назву й надсилає лише змінені поля", (): void => {
    test.notify({ i1: { ...itemDocument, name: "Мило", category: "bathroom", status: "low" } });
    test.vm.openItem("i1");
    expect(test.vm.getSnapshot().editor).toMatchObject({
      id: "i1",
      name: "Мило",
      category: "bathroom",
      status: "low",
    });
    expect(
      test.vm.saveItem({
        name: " ",
        category: "bathroom",
        status: "low",
        priority: "necessary",
        quantity: "",
      }),
    ).toBe(uk.chemicals.nameRequired);
    expect(test.vm.getSnapshot().editor).not.toBeNull();
    expect(
      test.vm.saveItem({
        name: "  Нове мило  ",
        category: "kitchen",
        status: "low",
        priority: "necessary",
        quantity: "",
      }),
    ).toBeNull();
    expect(test.updateItem).toHaveBeenCalledWith(
      "h1",
      "i1",
      { name: "Нове мило", category: "kitchen" },
      "u1",
    );
    expect(test.vm.getSnapshot().editor).toBeNull();
  });

  it("показує колонку за запитом і зберігає дробову кількість", (): void => {
    test.notify({ i1: { ...itemDocument, status: "low", quantity: 2.5 } });
    expect(test.vm.getSnapshot().settings.showQuantity).toBe(false);
    test.vm.toggleQuantity();
    expect(test.vm.getSnapshot().settings.showQuantity).toBe(true);
    expect(test.vm.getSnapshot().rows[0]?.quantityLabel).toBe("2,5");
    test.vm.openItem("i1");
    expect(
      test.vm.saveItem({
        name: "Порошок",
        category: "laundry",
        status: "low",
        priority: "necessary",
        quantity: "0,5",
      }),
    ).toBeNull();
    expect(test.updateItem).toHaveBeenCalledWith("h1", "i1", { quantity: 0.5 }, "u1");
  });

  it("видаляє вибрану позицію й закриває картку", (): void => {
    test.notify({ i1: itemDocument });
    test.vm.openItem("i1");
    test.vm.deleteItem();
    expect(test.deleteItem).toHaveBeenCalledWith("h1", "i1");
    expect(test.vm.getSnapshot().editor).toBeNull();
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

    it("типово — за статусом («немає» зверху), далі за назвою за українською абеткою", (): void => {
      expect(names()).toEqual(["Губки", "Відбілювач", "Їдкий засіб", "Ялинкове мило", "Порошок"]);
      expect(test.vm.getSnapshot().rows[0]).toEqual({
        id: "i4",
        name: "Губки",
        priority: "necessary",
        status: "urgent",
        statusLabel: "Немає",
        quantity: null,
        quantityLabel: "—",
        toggleLabel: "Губки: Немає. Змінити на «Є»",
        categoryLabel: "Кухня",
        categoryTone: "violet",
      });
    });

    it("повторний вибір статусу перевертає лише статуси, однакові — далі за назвою А–Я", (): void => {
      test.vm.sortBy("status");

      expect(names()).toEqual(["Порошок", "Відбілювач", "Їдкий засіб", "Ялинкове мило", "Губки"]);
    });

    it("за категорією — далі за статусом і назвою, в обох напрямках", (): void => {
      test.vm.sortBy("category");
      expect(names()).toEqual(["Відбілювач", "Порошок", "Губки", "Їдкий засіб", "Ялинкове мило"]);

      test.vm.sortBy("category");
      expect(names()).toEqual(["Їдкий засіб", "Ялинкове мило", "Губки", "Відбілювач", "Порошок"]);
    });

    it("за назвою — А–Я, потім Я–А, третій дотик знову А–Я", (): void => {
      const ascending = ["Відбілювач", "Губки", "Їдкий засіб", "Порошок", "Ялинкове мило"];
      test.vm.sortBy("name");
      expect(names()).toEqual(ascending);

      test.vm.sortBy("name");
      expect(names()).toEqual(ascending.toReversed());

      test.vm.sortBy("name");
      expect(names()).toEqual(ascending);
    });

    it("однакові назви — за статусом, «немає» зверху, в обох напрямках", (): void => {
      test.notify({
        i1: { ...itemDocument, name: "Мило", status: "ok" },
        i2: { ...itemDocument, name: "Мило", status: "urgent" },
      });
      const ids = (): string[] => test.vm.getSnapshot().rows.map((row): string => row.id);
      test.vm.sortBy("name");
      expect(ids()).toEqual(["i2", "i1"]);

      test.vm.sortBy("name");
      expect(ids()).toEqual(["i2", "i1"]);
    });

    it("інший стовпець починає з типового напрямку", (): void => {
      test.vm.sortBy("status");
      test.vm.sortBy("name");

      expect(test.vm.getSnapshot().settings).toMatchObject({
        sortBy: "name",
        sortDirection: "ascending",
      });
    });

    it("без стовпця категорії — за статусом у типовому напрямку, повернутий стовпець повертає вибір", (): void => {
      test.vm.sortBy("category");
      test.vm.sortBy("category");
      test.vm.toggleCategory();
      expect(test.vm.getSnapshot().settings).toEqual({
        showCategory: false,
        showPriority: false,
        showQuantity: false,
        sortBy: "status",
        sortDirection: "ascending",
      });
      expect(names()[0]).toBe("Губки");

      test.vm.toggleCategory();
      expect(test.vm.getSnapshot().settings).toEqual({
        showCategory: true,
        showPriority: false,
        showQuantity: false,
        sortBy: "category",
        sortDirection: "descending",
      });
    });

    it("невідомий збережений стовпець — сортування за статусом", (): void => {
      localStorage.setItem(
        "chemicals.listSettings",
        JSON.stringify({ state: { sortBy: "expiry", sortDirection: null }, version: 0 }),
      );
      test = createTestChemicalsList();
      test.notify({
        i1: { ...itemDocument, name: "Губки", status: "ok" },
        i2: { ...itemDocument, name: "Мило", status: "urgent" },
      });

      expect(names()).toEqual(["Мило", "Губки"]);
    });
  });

  describe("порядок після дотику до статусу", (): void => {
    const documents = {
      i1: { ...itemDocument, name: "Губки", category: "kitchen", status: "low" },
      i2: { ...itemDocument, name: "Мило", category: "bathroom", status: "low" },
      i3: { ...itemDocument, name: "Порошок", category: "laundry", status: "ok" },
    };

    beforeEach((): void => {
      // Підписка одразу повертає записане, як локальний кеш Firestore.
      let current: Record<string, unknown> = documents;
      test.setStatus.mockImplementation((_householdId, id, status): Promise<void> => {
        current = { ...current, [id]: { ...itemDocument, ...current[id]!, status } };
        test.notify(current, true);
        return Promise.resolve();
      });
      test.notify(documents);
    });

    it("рядки не рухаються, а вміст актуальний", (): void => {
      test.vm.toggleStatus("i2");
      test.vm.toggleStatus("i3");

      expect(names()).toEqual(["Губки", "Мило", "Порошок"]);
      expect(test.vm.getSnapshot().rows.map((row): string => row.status)).toEqual([
        "low",
        "urgent",
        "low",
      ]);
    });

    it("нова позиція стає в кінець і лишається там після дотику, видалена зникає", (): void => {
      test.vm.toggleStatus("i1");
      const { i2, i3 } = documents;
      const i4 = { ...itemDocument, name: "Аміак", status: "urgent" };
      const i5 = { ...itemDocument, name: "Білизна", status: "urgent" };
      test.setStatus.mockResolvedValue(undefined);
      test.notify({ i2, i3, i4, i5 });
      expect(names()).toEqual(["Мило", "Порошок", "Аміак", "Білизна"]);

      test.vm.toggleStatus("i4");
      test.notify({ i2, i3, i4: { ...i4, status: "ok" }, i5 });
      expect(names()).toEqual(["Мило", "Порошок", "Аміак", "Білизна"]);
    });

    it("«Сортувати» видно, лише коли порядок не відповідає сортуванню", (): void => {
      expect(test.vm.getSnapshot().canSort).toBe(false);

      // «мало» → «немає»: позиція має стояти першою.
      test.vm.toggleStatus("i2");
      expect(test.vm.getSnapshot().canSort).toBe(true);

      // «немає» → «є» → «мало»: статус знову початковий.
      test.vm.toggleStatus("i2");
      test.vm.toggleStatus("i2");
      expect(test.vm.getSnapshot().canSort).toBe(false);

      // «мало» → «немає»: позиція й так перша.
      test.vm.toggleStatus("i1");
      expect(test.vm.getSnapshot().canSort).toBe(false);
    });

    it("«Сортувати» застосовує сортування в тому самому напрямку й зникає", (): void => {
      test.vm.sortBy("status");
      expect(names()).toEqual(["Порошок", "Губки", "Мило"]);
      test.vm.toggleStatus("i1");
      expect(names()).toEqual(["Порошок", "Губки", "Мило"]);

      test.vm.applySort();

      expect(names()).toEqual(["Порошок", "Мило", "Губки"]);
      expect(test.vm.getSnapshot()).toMatchObject({
        canSort: false,
        settings: { sortBy: "status", sortDirection: "descending" },
      });
    });

    it("сортування за назвою від статусу не залежить — «Сортувати» не з'являється", (): void => {
      test.vm.sortBy("name");
      test.vm.toggleStatus("i2");

      expect(test.vm.getSnapshot().canSort).toBe(false);
    });

    it("вибір стовпця чи напрямку сортує заново", (): void => {
      test.vm.toggleStatus("i2");
      test.vm.sortBy("status");
      expect(names()).toEqual(["Порошок", "Губки", "Мило"]);

      test.vm.toggleStatus("i3");
      test.vm.sortBy("category");
      expect(names()).toEqual(["Порошок", "Губки", "Мило"]);
      expect(test.vm.getSnapshot().canSort).toBe(false);
    });

    it("схована категорія сортує заново, лише якщо сортували за нею", (): void => {
      test.vm.toggleStatus("i2");
      test.vm.toggleCategory();
      expect(names()).toEqual(["Губки", "Мило", "Порошок"]);

      test.vm.toggleCategory();
      test.vm.sortBy("category");
      expect(names()).toEqual(["Порошок", "Губки", "Мило"]);

      test.vm.toggleStatus("i3");
      test.vm.toggleCategory();
      expect(names()).toEqual(["Мило", "Губки", "Порошок"]);
    });

    it("нове відкриття екрана (новий viewmodel) сортує заново", (): void => {
      test.vm.toggleStatus("i2");

      expect(names()).toEqual(["Губки", "Мило", "Порошок"]);
      const rows = test.createViewModel().getSnapshot().rows;
      expect(rows.map((row): string => row.name)).toEqual(["Мило", "Губки", "Порошок"]);
    });

    it("зміни до першого дотику сортуються", (): void => {
      test.notify({ ...documents, i3: { ...documents.i3, status: "urgent" } });

      expect(names()).toEqual(["Порошок", "Губки", "Мило"]);
    });
  });

  describe("перемикання статусу", (): void => {
    it("швидкі дотики: кожен наступний статус — від актуального, а не від показаного раніше", (): void => {
      // Підписка одразу повертає записане, як локальний кеш Firestore.
      test.setStatus.mockImplementation((_householdId, id, status): Promise<void> => {
        test.notify({ [id]: { ...itemDocument, status } }, true);
        return Promise.resolve();
      });
      test.notify({ i1: itemDocument });

      const shown = [1, 2, 3, 4].map((): string | undefined => {
        test.vm.toggleStatus("i1");
        return test.vm.getSnapshot().rows[0]?.status;
      });

      expect(shown).toEqual(["low", "urgent", "ok", "low"]);
      expect(test.setStatus.mock.calls.map((call): string => call[2])).toEqual(shown);
    });

    it("позиції вже немає — нічого не пише", (): void => {
      test.notify({});
      test.vm.toggleStatus("i1");

      expect(test.setStatus).not.toHaveBeenCalled();
    });

    it("відмова сервера — повідомлення з назвою позиції", async (): Promise<void> => {
      test.notify({ i1: itemDocument });
      expect(test.vm.getSnapshot().statusError).toBeNull();

      test.setStatus.mockRejectedValueOnce({ code: "permission-denied" });
      test.vm.toggleStatus("i1");
      await vi.advanceTimersByTimeAsync(0);

      expect(test.vm.getSnapshot().statusError).toBe(uk.chemicals.statusFailed("Порошок"));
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
    it("обрізає пробіли, передає вибраний статус, порожню назву не зберігає", async (): Promise<void> => {
      await expect(test.vm.add(newItem("  ", "laundry"))).resolves.toBe(uk.chemicals.nameRequired);
      expect(test.add).not.toHaveBeenCalled();

      await expect(
        test.vm.add({ ...newItem(" Мило ", "bathroom"), status: "low" }),
      ).resolves.toBeNull();
      expect(test.add.mock.calls[0]?.[1]).toMatchObject({
        name: "Мило",
        category: "bathroom",
        status: "low",
      });
      expect(test.vm.getSnapshot().addSuccess).toBe(uk.chemicals.addSucceeded("Мило"));
    });

    it("передає потребу й кількість, неправильну кількість не зберігає", async (): Promise<void> => {
      await expect(
        test.vm.add({ ...newItem("Мило", "bathroom"), priority: "desirable", quantity: "-1" }),
      ).resolves.toBe(uk.itemEditor.quantityInvalid);
      await expect(
        test.vm.add({
          ...newItem("Мило", "bathroom"),
          priority: "desirable",
          quantity: "1000000001",
        }),
      ).resolves.toBe(uk.itemEditor.quantityInvalid);
      expect(test.add).not.toHaveBeenCalled();

      await expect(
        test.vm.add({ ...newItem("Мило", "bathroom"), priority: "desirable", quantity: "2,5" }),
      ).resolves.toBeNull();
      expect(test.add.mock.calls[0]?.[1]).toMatchObject({ priority: "desirable", quantity: 2.5 });
    });

    it("спершу перевіряє назву, потім кількість", async (): Promise<void> => {
      await expect(test.vm.add({ ...newItem(" ", "bathroom"), quantity: "-1" })).resolves.toBe(
        uk.chemicals.nameRequired,
      );
      await expect(
        test.vm.add({ ...newItem("а".repeat(81), "bathroom"), quantity: "-1" }),
      ).resolves.toBe(uk.chemicals.nameTooLong);
      expect(test.add).not.toHaveBeenCalled();
    });

    it("пропонує варіанти потреби: необхідно, бажано", (): void => {
      expect(test.vm.getSnapshot().priorities.map(({ value }): string => value)).toEqual([
        "necessary",
        "desirable",
      ]);
    });

    it("початкові значення форми: категорія модуля, кількість 1, «необхідно», статус «є»", (): void => {
      expect(test.vm.getSnapshot().addDefaults).toEqual({
        category: "laundry",
        quantity: "1",
        priority: "necessary",
        status: "ok",
      });
    });

    it("показує adding під час запису й скидає повідомлення після clearAddFeedback", async (): Promise<void> => {
      let resolveAdd: (() => void) | undefined;
      test.add.mockReturnValueOnce(
        new Promise<void>((resolve): void => {
          resolveAdd = resolve;
        }),
      );

      const pending = test.vm.add(newItem("Молоко", "other"));
      expect(test.vm.getSnapshot()).toMatchObject({ adding: true, addSuccess: null });

      resolveAdd?.();
      await expect(pending).resolves.toBeNull();
      expect(test.vm.getSnapshot()).toMatchObject({
        adding: false,
        addSuccess: uk.chemicals.addSucceeded("Молоко"),
      });

      test.vm.clearAddFeedback();
      expect(test.vm.getSnapshot().addSuccess).toBeNull();
    });

    it("скидає спінер при clearAddFeedback і не повертає старий результат", async (): Promise<void> => {
      let resolveAdd: (() => void) | undefined;
      test.add.mockReturnValueOnce(
        new Promise<void>((resolve): void => {
          resolveAdd = resolve;
        }),
      );

      const pending = test.vm.add(newItem("Сир", "other"));
      expect(test.vm.getSnapshot().adding).toBe(true);

      test.vm.clearAddFeedback();
      expect(test.vm.getSnapshot()).toMatchObject({ adding: false, addSuccess: null });

      resolveAdd?.();
      await expect(pending).resolves.toBeNull();
      expect(test.vm.getSnapshot()).toMatchObject({ adding: false, addSuccess: null });
    });

    it("при повільній відповіді сервера не тримає спінер довше 5 секунд і оновлює статус після підтвердження", async (): Promise<void> => {
      let resolveAdd: (() => void) | undefined;
      test.add.mockReturnValueOnce(
        new Promise<void>((resolve): void => {
          resolveAdd = resolve;
        }),
      );

      const pending = test.vm.add(newItem("Йогурт", "other"));
      expect(test.vm.getSnapshot().adding).toBe(true);

      await vi.advanceTimersByTimeAsync(5_000);
      await expect(pending).resolves.toBeNull();
      expect(test.vm.getSnapshot()).toMatchObject({
        adding: false,
        addSuccess: uk.chemicals.addSyncing("Йогурт"),
      });

      resolveAdd?.();
      await vi.advanceTimersByTimeAsync(0);
      expect(test.vm.getSnapshot()).toMatchObject({
        adding: false,
        addSuccess: uk.chemicals.addSucceeded("Йогурт"),
      });
    });

    it("офлайн не тримає лоадер і повідомляє про локальне збереження", async (): Promise<void> => {
      test.connectivity.setState({ online: false });
      test.add.mockReturnValueOnce(new Promise<void>((): void => {}));

      await expect(test.vm.add(newItem("Хліб", "kitchen"))).resolves.toBeNull();
      expect(test.vm.getSnapshot()).toMatchObject({
        adding: false,
        addSuccess: uk.chemicals.addQueued("Хліб"),
      });
    });

    it("довжину рахує в символах, як правила: 80 емодзі — можна, 81 літера — ні", async (): Promise<void> => {
      await expect(test.vm.add(newItem("🧼".repeat(80), "bathroom"))).resolves.toBeNull();
      await expect(test.vm.add(newItem("а".repeat(81), "bathroom"))).resolves.toBe(
        uk.chemicals.nameTooLong,
      );
    });

    it("відмова сервера — помилка з назвою позиції", async (): Promise<void> => {
      test.add.mockRejectedValueOnce({ code: "permission-denied" });
      await expect(test.vm.add(newItem("Мило", "bathroom"))).resolves.toBe(
        uk.chemicals.addFailed("Мило"),
      );

      expect(test.vm.getSnapshot()).toMatchObject({
        adding: false,
        addSuccess: null,
        addError: uk.chemicals.addFailed("Мило"),
      });
    });
  });

  describe("пошук за назвою", (): void => {
    beforeEach((): void => {
      test.notify({
        i1: { ...itemDocument, name: "Порошок для посуду" },
        i2: { ...itemDocument, name: "Мило" },
        i3: { ...itemDocument, name: "Пральний порошок" },
        i4: { ...itemDocument, name: "Об’єднаний порошок" },
      });
    });

    it("без таблиці пошуку немає, з таблицею — згорнутий і порожній", (): void => {
      expect(search()).toEqual({
        expanded: false,
        query: "",
        matchIds: [],
        currentId: null,
        counter: null,
        noMatches: false,
      });
      test.notify({});
      expect(search()).toBeNull();
    });

    it("збіги — серед рядків таблиці в її порядку", (): void => {
      test.vm.search.open();
      test.vm.search.change(" ПОРОШ ");
      // За назвою: «Об’єднаний…», «Порошок для посуду», «Пральний…».
      expect(search()).toMatchObject({
        expanded: true,
        matchIds: ["i4", "i1", "i3"],
        currentId: "i4",
        counter: "1 з 3",
        noMatches: false,
      });
    });

    it("поточний збіг лишається тим самим рядком, поки підходить", (): void => {
      test.vm.search.change("порошок");
      test.vm.search.next();
      expect(search()?.currentId).toBe("i1");
      test.notify({
        i1: { ...itemDocument, name: "Порошок для посуду" },
        i3: { ...itemDocument, name: "Пральний порошок" },
        i4: { ...itemDocument, name: "Об’єднаний порошок" },
        i5: { ...itemDocument, name: "Ароматний порошок" },
      });
      expect(search()).toMatchObject({ currentId: "i1", counter: "3 з 4" });
      test.notify({ i3: { ...itemDocument, name: "Пральний порошок" } });
      expect(search()).toMatchObject({ currentId: "i3", counter: null });
    });

    it("новий екран — порожній пошук", (): void => {
      test.vm.search.open();
      test.vm.search.change("мило");
      expect(test.createViewModel().getSnapshot().search).toMatchObject({
        expanded: false,
        query: "",
      });
    });
  });
});
