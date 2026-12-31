import { createStore, type StoreApi } from "zustand/vanilla";
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import { Column } from "../../../../shared/consts/tableSort.ts";
import type { RouterNavigation } from "../../../../shared/types/router.ts";
import { createTestShoppingStore, itemDocument } from "../../stores/__tests__/fakeShoppingApi.ts";
import { ShoppingListSettingsStore } from "../../stores/ShoppingListSettingsStore.ts";
import { ShoppingListViewModel, type ShoppingListView } from "../ShoppingListViewModel.ts";

describe("ShoppingListViewModel", (): void => {
  let test: ReturnType<typeof createTestShoppingStore>;
  let connectivity: StoreApi<{ online: boolean }>;
  let navigate: Mock<RouterNavigation["navigate"]>;
  let vm: ShoppingListViewModel;
  const names = (): string[] => vm.getSnapshot().rows.map((row): string => row.name);
  const search = (): ShoppingListView["search"] => vm.getSnapshot().search;

  beforeEach((): void => {
    vi.useFakeTimers();
    vi.spyOn(console, "error").mockImplementation((): void => {});
    test = createTestShoppingStore();
    test.store.start({ householdId: "h1", uid: "u1" });
    connectivity = createStore<{ online: boolean }>()((): { online: boolean } => ({
      online: true,
    }));
    navigate = vi.fn<RouterNavigation["navigate"]>().mockResolvedValue(undefined);
    vm = new ShoppingListViewModel(
      test.store,
      new ShoppingListSettingsStore(),
      connectivity,
      { navigate },
      "/stocks/chemicals",
    );
  });

  afterEach((): void => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("стовпець пріоритету можна показати й приховати", (): void => {
    expect(vm.getSnapshot().settings.showPriority).toBe(false);
    vm.togglePriorityColumn();
    expect(vm.getSnapshot().settings.showPriority).toBe(true);
    vm.togglePriorityColumn();
    expect(vm.getSnapshot().settings.showPriority).toBe(false);
  });

  it("сортує покупки за пріоритетом", (): void => {
    test.notify({
      i1: { ...itemDocument, name: "Мило", priority: "desirable" },
      i2: { ...itemDocument, name: "Хліб", priority: "necessary" },
    });
    vm.togglePriorityColumn();
    vm.sortBy(Column.Priority);
    expect(names()).toEqual(["Хліб", "Мило"]);
    vm.sortBy(Column.Priority);
    expect(names()).toEqual(["Мило", "Хліб"]);
  });

  it("сортує за розділом і повертає сортування за статусом, коли стовпець приховано", (): void => {
    test.notify({
      i1: { ...itemDocument, name: "Мило", module: "chemicals" },
      i2: { ...itemDocument, name: "Хліб", module: "groceries" },
      i3: { ...itemDocument, name: "Вітамін", module: "pharmacy" },
    });
    expect(vm.getSnapshot().settings.showModule).toBe(true);
    vm.sortBy(Column.Module);
    expect(names()).toEqual(["Вітамін", "Хліб", "Мило"]);
    vm.toggleModuleColumn();
    expect(vm.getSnapshot().settings).toMatchObject({ showModule: false, sortBy: Column.Status });
    vm.toggleModuleColumn();
    expect(vm.getSnapshot().settings.sortBy).toBe(Column.Module);
  });

  it("фільтрує за пріоритетом", (): void => {
    test.notify({
      i1: { ...itemDocument, priority: "necessary" },
      i2: { ...itemDocument, priority: "desirable" },
    });
    expect(vm.getSnapshot().rows).toHaveLength(2);
    vm.toggleOnlyNecessary();
    expect(vm.getSnapshot().rows.map((row): string => row.id)).toEqual(["i1"]);
    test.notify({ i1: { ...itemDocument, priority: "desirable" } });
    expect(vm.getSnapshot().content).toBe("filtered");
    vm.toggleOnlyNecessary();
    expect(vm.getSnapshot().rows).toHaveLength(1);
  });

  it("зберігає кількість із таблиці, перевіряє значення та дозволяє очистити", (): void => {
    test.notify({ i1: { ...itemDocument, status: "low", quantity: 2 } });
    expect(vm.saveQuantity("i1", "-1")).toBe(uk.itemEditor.quantityInvalid);
    expect(test.updateItem).not.toHaveBeenCalled();
    expect(vm.saveQuantity("i1", "0,5")).toBeNull();
    expect(test.updateItem).toHaveBeenCalledWith(
      "h1",
      "i1",
      { shoppingQuantity: 0.5, inCart: true },
      "u1",
    );
    test.notify({ i1: { ...itemDocument, status: "low", quantity: 2, shoppingQuantity: 0.5 } });
    expect(vm.saveQuantity("i1", "")).toBeNull();
    expect(test.updateItem).toHaveBeenCalledWith(
      "h1",
      "i1",
      { shoppingQuantity: 0, inCart: false },
      "u1",
    );
  });

  it("рахує покупки кожної позиції окремо від запасу", (): void => {
    test.notify({
      i1: { ...itemDocument, quantity: 12, shoppingQuantity: 2 },
      i2: { ...itemDocument, quantity: 7 },
    });
    expect(vm.getSnapshot().rows.find((row): boolean => row.id === "i1")?.quantity).toBe(2);
    expect(vm.getSnapshot().rows.find((row): boolean => row.id === "i2")?.quantity).toBe(0);
    vm.saveQuantity("i1", "3");
    vm.saveQuantity("i2", "1");
    expect(test.updateItem).toHaveBeenCalledTimes(2);
    expect(test.updateItem).toHaveBeenCalledWith(
      "h1",
      "i1",
      { shoppingQuantity: 3, inCart: true },
      "u1",
    );
    expect(test.updateItem).toHaveBeenCalledWith(
      "h1",
      "i2",
      { shoppingQuantity: 1, inCart: true },
      "u1",
    );
  });

  it("редагує позицію з її власними категоріями та статусом", (): void => {
    test.notify({ i1: { ...itemDocument, name: "Мило", category: "bathroom", status: "low" } });
    vm.openItem("i1");
    expect(vm.getSnapshot().editor?.categories).toContainEqual({
      value: "kitchen",
      label: "Кухня",
    });
    vm.saveItem({
      name: "Мило",
      category: "bathroom",
      status: "ok",
      priority: "necessary",
      quantity: "",
    });
    expect(test.updateItem).toHaveBeenCalledWith("h1", "i1", { status: "ok" }, "u1");
    expect(vm.getSnapshot().editor).toBeNull();
  });

  it("перемикає потребу з таблиці", (): void => {
    test.notify({
      i1: { ...itemDocument, priority: "necessary" },
      i2: { ...itemDocument, priority: "desirable" },
    });
    vm.togglePriority("i1");
    vm.togglePriority("i2");
    expect(test.updateItem).toHaveBeenCalledWith("h1", "i1", { priority: "desirable" }, "u1");
    expect(test.updateItem).toHaveBeenCalledWith("h1", "i2", { priority: "necessary" }, "u1");
  });

  it("змінює потребу в картці позиції", (): void => {
    test.notify({ i1: { ...itemDocument, name: "Мило", category: "bathroom", status: "low" } });
    vm.openItem("i1");
    expect(vm.getSnapshot().editor?.priorities).toEqual([
      { value: "necessary", label: "Необхідно" },
      { value: "desirable", label: "Бажано" },
    ]);
    vm.saveItem({
      name: "Мило",
      category: "bathroom",
      status: "low",
      priority: "desirable",
      quantity: "",
    });
    expect(test.updateItem).toHaveBeenCalledWith("h1", "i1", { priority: "desirable" }, "u1");
  });

  describe("порядок і стовпці", (): void => {
    beforeEach((): void => {
      test.notify({
        i1: { ...itemDocument, name: "Ялинкове мило", category: "bathroom", status: "low" },
        i2: { ...itemDocument, name: "Губки", category: "kitchen", status: "urgent" },
        i3: { ...itemDocument, name: "Відбілювач", category: "laundry", status: "low" },
        i4: { ...itemDocument, name: "Їдкий засіб", category: "unknown", status: "urgent" },
      });
    });

    it("типово — за статусом («немає» зверху), далі за назвою; категорія з uk, колір нейтральний", (): void => {
      expect(names()).toEqual(["Губки", "Їдкий засіб", "Відбілювач", "Ялинкове мило"]);
      expect(vm.getSnapshot().rows[0]).toEqual({
        module: "chemicals",
        moduleLabel: "Хімія",
        id: "i2",
        inCart: false,
        cartToggleLabel: uk.shopping.cartToggle("Губки"),
        name: "Губки",
        priority: "necessary",
        status: "urgent",
        statusLabel: "Немає",
        quantity: 0,
        quantityLabel: "0",
        categoryLabel: "Кухня",
        categoryTone: "neutral",
      });
      expect(vm.getSnapshot().rows[1]?.categoryLabel).toBe(uk.shopping.unknownCategory);
    });

    it("повторний вибір статусу перевертає напрям; однакові — далі за назвою А–Я", (): void => {
      vm.sortBy("status");

      expect(vm.getSnapshot().settings).toMatchObject({
        sortBy: "status",
        sortDirection: "descending",
      });
      expect(names()).toEqual(["Відбілювач", "Ялинкове мило", "Губки", "Їдкий засіб"]);
    });

    it("за назвою — А–Я, потім Я–А", (): void => {
      const ascending = ["Відбілювач", "Губки", "Їдкий засіб", "Ялинкове мило"];
      vm.sortBy("name");
      expect(names()).toEqual(ascending);

      vm.sortBy("name");
      expect(names()).toEqual(ascending.toReversed());
    });

    it("за категорією — за підписом, далі за статусом і назвою", (): void => {
      vm.sortBy("category");
      // Ванна, Інше, Кухня, Пральня.
      expect(names()).toEqual(["Ялинкове мило", "Їдкий засіб", "Губки", "Відбілювач"]);

      vm.sortBy("category");
      expect(names()).toEqual(["Відбілювач", "Губки", "Їдкий засіб", "Ялинкове мило"]);
    });

    it("схований стовпець сортування — за статусом, а з поверненням стовпця вибір повертається", (): void => {
      vm.sortBy("category");
      vm.sortBy("category");
      vm.toggleCategoryColumn();

      expect(vm.getSnapshot().settings).toEqual({
        showModule: true,
        onlyNecessary: false,
        showStatus: true,
        showCategory: false,
        showPriority: false,
        showQuantity: false,
        sortBy: "status",
        sortDirection: "ascending",
      });
      expect(names()).toEqual(["Губки", "Їдкий засіб", "Відбілювач", "Ялинкове мило"]);

      vm.toggleCategoryColumn();
      expect(vm.getSnapshot().settings).toMatchObject({
        sortBy: "category",
        sortDirection: "descending",
      });
    });

    it("схований статус: сортування за статусом у типовому напрямку", (): void => {
      vm.sortBy("status");
      vm.toggleStatusColumn();

      expect(vm.getSnapshot().settings).toEqual({
        showModule: true,
        onlyNecessary: false,
        showStatus: false,
        showCategory: true,
        showPriority: false,
        showQuantity: false,
        sortBy: "status",
        sortDirection: "ascending",
      });
      expect(names()).toEqual(["Губки", "Їдкий засіб", "Відбілювач", "Ялинкове мило"]);
    });
  });

  describe("що на місці таблиці", (): void => {
    it("рахує відмітки й передає дії кошика", (): void => {
      test.notify({ i1: { ...itemDocument, inCart: true }, i2: itemDocument });
      expect(vm.getSnapshot().cartCount).toBe(1);
      vm.toggleCart("i2", true);
      expect(test.setInCart).toHaveBeenCalledExactlyOnceWith("h1", "i2", true, "u1", 1);
      vm.finishShopping();
      expect(test.finishShopping).toHaveBeenCalledExactlyOnceWith(
        "h1",
        [{ id: "i1", quantity: 0 }],
        "u1",
      );
      test.notify({});
      expect(vm.getSnapshot().cartCount).toBe(0);
    });
    it("лоадер «Завершити покупки» — поки сервер не підтвердив і лише з мережею", (): void => {
      test.notify({ i1: { ...itemDocument, inCart: true } });
      test.finishShopping.mockReturnValueOnce(new Promise<void>((): void => {}));
      vm.finishShopping();
      expect(vm.getSnapshot().finishing).toBe(true);
      connectivity.setState({ online: false });
      expect(vm.getSnapshot().finishing).toBe(false);
    });
    it("лоадер, поки сервер не відповів; без мережі — пояснення", (): void => {
      test.notify({}, true);
      expect(vm.getSnapshot().content).toBe("loading");

      connectivity.setState({ online: false });
      expect(vm.getSnapshot().content).toBe("offline");
    });

    it("порожній список від сервера — «Усе є», кнопка веде до хімії", (): void => {
      test.notify({});

      expect(vm.getSnapshot().content).toBe("empty");
      vm.openChemicals();
      expect(navigate).toHaveBeenCalledWith("/stocks/chemicals");
    });

    it("помилка завантаження з «Спробувати ще»", (): void => {
      vi.advanceTimersByTime(10_000);
      expect(vm.getSnapshot()).toMatchObject({ content: null, loadError: uk.shopping.loadFailed });

      vm.retry();
      expect(test.subscribe).toHaveBeenCalledTimes(2);
    });

    it("з позиціями — таблиця", (): void => {
      test.notify({ i1: itemDocument });

      expect(vm.getSnapshot().content).toBe("table");
    });
  });

  describe("пошук за назвою", (): void => {
    beforeEach((): void => {
      test.notify({
        i1: { ...itemDocument, name: "Порошок", priority: "necessary" },
        i2: { ...itemDocument, name: "Хліб", module: "groceries", category: "bread" },
        i3: { ...itemDocument, name: "Порошок дитячий", priority: "desirable" },
        i4: { ...itemDocument, name: "Гель-порошок", priority: "necessary" },
      });
    });

    it("рахує збіги лише серед видимих рядків у порядку таблиці", (): void => {
      vm.search.open();
      vm.search.change("порошок");
      // За статусом, далі за назвою: «Гель-порошок», «Порошок», «Порошок дитячий».
      expect(search()).toMatchObject({
        expanded: true,
        matchIds: ["i4", "i1", "i3"],
        currentId: "i4",
        counter: "1 з 3",
      });
      vm.toggleOnlyNecessary();
      expect(search()).toMatchObject({ matchIds: ["i4", "i1"], counter: "1 з 2" });
    });

    it("без таблиці пошуку немає", (): void => {
      test.notify({});
      expect(search()).toBeNull();
    });

    it("поточний збіг лишається тим самим рядком, поки видимий", (): void => {
      vm.search.change("порошок");
      vm.search.next();
      expect(search()?.currentId).toBe("i1");
      vm.toggleOnlyNecessary();
      expect(search()).toMatchObject({ currentId: "i1", counter: "2 з 2" });
    });
  });
});
