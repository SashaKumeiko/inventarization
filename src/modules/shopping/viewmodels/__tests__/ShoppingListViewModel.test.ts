import { Car, Package, SprayCan } from "lucide-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import { Column } from "../../../../shared/consts/tableSort.ts";
import type { CatalogSection } from "../../../catalog/index.ts";
import type { ShoppingListViewModel, ShoppingListView } from "../ShoppingListViewModel.ts";
import { createTestShoppingList, itemDocument } from "./testShoppingList.ts";

describe("ShoppingListViewModel", (): void => {
  let test: ReturnType<typeof createTestShoppingList>;
  let vm: ShoppingListViewModel;
  const names = (): string[] => vm.getSnapshot().rows.map((row): string => row.name);
  /** Змінює один розділ каталогу. */
  const patchSection = (id: string, changes: Partial<CatalogSection>): void =>
    test.setSections((sections): readonly CatalogSection[] =>
      sections.map((section): CatalogSection =>
        section.id === id ? { ...section, ...changes } : section,
      ),
    );
  const search = (): ShoppingListView["search"] => vm.getSnapshot().search;

  beforeEach((): void => {
    vi.useFakeTimers();
    vi.spyOn(console, "error").mockImplementation((): void => {});
    test = createTestShoppingList();
    ({ vm } = test);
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

  it("сортує за розділом у порядку каталогу й повертає сортування за статусом, коли стовпець приховано", (): void => {
    test.notify({
      i1: { ...itemDocument, name: "Мило", module: "chemicals" },
      i2: { ...itemDocument, name: "Хліб", module: "groceries" },
      i3: { ...itemDocument, name: "Вітамін", module: "pharmacy" },
    });
    expect(vm.getSnapshot().settings.showModule).toBe(true);
    vm.sortBy(Column.Module);
    expect(names()).toEqual(["Хліб", "Мило", "Вітамін"]);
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

    it("типово — за статусом («немає» зверху), далі за назвою; розділ, категорія й колір — з каталогу", (): void => {
      expect(names()).toEqual(["Губки", "Їдкий засіб", "Відбілювач", "Ялинкове мило"]);
      expect(vm.getSnapshot().rows[0]).toEqual({
        module: { id: "chemicals", label: "Хімія", icon: SprayCan },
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
        categoryTone: "violet",
      });
      expect(vm.getSnapshot().rows[1]).toMatchObject({
        categoryLabel: "Інше",
        categoryTone: "neutral",
      });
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

    it("за категорією — у порядку розділу в каталозі, далі за статусом і назвою", (): void => {
      vm.sortBy("category");
      // Пральня, Кухня, Ванна, Інше.
      expect(names()).toEqual(["Відбілювач", "Губки", "Ялинкове мило", "Їдкий засіб"]);

      vm.sortBy("category");
      expect(names()).toEqual(["Їдкий засіб", "Ялинкове мило", "Губки", "Відбілювач"]);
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
      test.connectivity.setState({ online: false });
      expect(vm.getSnapshot().finishing).toBe(false);
    });
    it("лоадер, поки сервер не відповів; без мережі — пояснення", (): void => {
      test.notify({}, true);
      expect(vm.getSnapshot().content).toBe("loading");

      test.connectivity.setState({ online: false });
      expect(vm.getSnapshot().content).toBe("offline");
    });

    it("порожній список від сервера — «Усе є», кнопка веде до хімії", (): void => {
      test.notify({});

      expect(vm.getSnapshot().content).toBe("empty");
      expect(vm.getSnapshot().openSection).toBe(uk.shopping.openChemicals);
      vm.openSection();
      expect(test.navigate).toHaveBeenCalledWith("/stocks/chemicals");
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

  describe("розділ і категорія з каталогу", (): void => {
    const own: CatalogSection = {
      id: "Garage00000000000000",
      page: "stocks",
      name: "Гараж",
      icon: "car",
      order: 9,
      hidden: false,
      categories: [
        {
          id: "Tools000000000000000",
          sectionId: "Garage00000000000000",
          name: "Інструменти",
          tone: "brown",
          order: 0,
          hidden: false,
        },
      ],
    };
    const ownItem = {
      ...itemDocument,
      name: "Свердло",
      module: own.id,
      category: "Tools000000000000000",
    };
    const input = { name: "Гель", status: "low", priority: "necessary", quantity: "" } as const;

    it("позиція власного розділу: поки каталог не завантажено — «Інше» з коробкою, далі — її розділ", (): void => {
      const onChange = vi.fn<() => void>();
      const unsubscribe = vm.subscribe(onChange);
      test.notify({ i1: ownItem, i2: itemDocument });
      vm.sortBy(Column.Module);
      expect(vm.getSnapshot().rows).toMatchObject([
        { id: "i2" },
        {
          id: "i1",
          module: { id: own.id, label: "Інше", icon: Package },
          categoryLabel: "Інше",
          categoryTone: "neutral",
        },
      ]);

      onChange.mockClear();
      test.setSections((sections): readonly CatalogSection[] => [own, ...sections]);
      unsubscribe();

      expect(onChange).toHaveBeenCalled();
      expect(vm.getSnapshot().rows).toMatchObject([
        {
          id: "i1",
          module: { label: "Гараж", icon: Car },
          categoryLabel: "Інструменти",
          categoryTone: "brown",
        },
        { id: "i2" },
      ]);
    });

    it("картка позиції невідомого розділу: лише «Інше», решта полів записується", (): void => {
      test.notify({ i1: ownItem });
      vm.openItem("i1");
      expect(vm.getSnapshot().editor).toMatchObject({
        category: "other",
        categories: [{ value: "other", label: "Інше" }],
      });

      vm.saveItem({ ...input, category: "other" });

      expect(test.updateItem).toHaveBeenCalledExactlyOnceWith("h1", "i1", { name: "Гель" }, "u1");
    });

    it("позиція прихованого розділу лишається з його назвою, іконкою й категоріями", (): void => {
      test.notify({ i1: { ...itemDocument, category: "kitchen" } });
      patchSection("chemicals", { name: "Побут", icon: "car", hidden: true });

      expect(vm.getSnapshot().rows).toMatchObject([
        { module: { id: "chemicals", label: "Побут", icon: Car }, categoryLabel: "Кухня" },
      ]);
    });

    it("категорії з різних розділів — розділ за розділом", (): void => {
      test.notify({
        i1: { ...itemDocument, name: "Пігулки", module: "pharmacy", category: "pain" },
        i2: { ...itemDocument, name: "Мило", category: "other" },
        i3: { ...itemDocument, name: "Хліб", module: "groceries", category: "bread" },
        i4: { ...itemDocument, name: "Губки", category: "kitchen" },
      });
      vm.sortBy(Column.Category);

      expect(names()).toEqual(["Хліб", "Губки", "Мило", "Пігулки"]);
    });

    describe("категорію сховали, поки картка відкрита", (): void => {
      beforeEach((): void => {
        test.notify({ i1: { ...itemDocument, category: "kitchen" } });
        vm.openItem("i1");
        test.setSections((sections): readonly CatalogSection[] =>
          sections.map((section): CatalogSection => ({
            ...section,
            categories: section.categories.map((category): (typeof section.categories)[number] => ({
              ...category,
              hidden: category.id === "kitchen",
            })),
          })),
        );
      });

      it("картка її більше не пропонує", (): void => {
        expect(vm.getSnapshot().editor?.categories.map(({ value }): string => value)).not.toContain(
          "kitchen",
        );
      });

      // «kitchen» — форма ще тримає сховану категорію, «other» — вибрано ту, що показана замість неї.
      it.each(["kitchen", "other"])(
        "у формі «%s»: решта полів записується, категорія — ні",
        (category): void => {
          expect(vm.saveItem({ ...input, category })).toBeNull();

          expect(test.updateItem).toHaveBeenCalledExactlyOnceWith(
            "h1",
            "i1",
            { name: "Гель" },
            "u1",
          );
          expect(vm.getSnapshot().editor).toBeNull();
        },
      );

      it("вибрана замість неї видима категорія записується", (): void => {
        vm.saveItem({ ...input, category: "bathroom" });

        expect(test.updateItem.mock.calls[0]?.[2]).toMatchObject({ category: "bathroom" });
      });
    });

    it("порожній список веде до перейменованої хімії за новою назвою, а без неї — до першого видимого", (): void => {
      test.notify({});
      patchSection("chemicals", { name: "Побут" });
      expect(vm.getSnapshot().openSection).toBe(uk.shopping.openSection("Побут"));

      patchSection("chemicals", { hidden: true });
      expect(vm.getSnapshot().openSection).toBe(uk.shopping.openSection("Продукти"));
      vm.openSection();
      expect(test.navigate).toHaveBeenCalledExactlyOnceWith("/stocks/groceries");

      test.setSections((sections): readonly CatalogSection[] =>
        sections.map((section): CatalogSection => ({ ...section, hidden: true })),
      );
      expect(vm.getSnapshot().openSection).toBeNull();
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
