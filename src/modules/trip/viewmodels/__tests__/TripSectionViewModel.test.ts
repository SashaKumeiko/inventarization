import { afterEach, describe, expect, it } from "vitest";
import { Column, SortDirection } from "../../../../shared/consts/tableSort.ts";
import { uk } from "../../../../shared/i18n/uk.ts";
import { formatQuantity } from "../../../../shared/utils/quantity.ts";
import { TRIP_ENTRY_QUANTITY_MAX } from "../../consts/limits.ts";
import type { CatalogSection, CatalogSections } from "../../../catalog/index.ts";
import {
  archivedTripListDocument,
  belongingItemDocument,
  createTestTrip,
  stockItemDocument,
  tripEntryDocument,
  tripListDocument,
} from "./testTrip.ts";

const QUANTITY_INVALID = uk.trip.quantityInvalid(formatQuantity(TRIP_ENTRY_QUANTITY_MAX));

/** Позиції розділу «Одяг і взуття», одна — з «Аптечки» й одна — з іншого розділу речей. */
const ITEMS = {
  i1: { ...belongingItemDocument, name: "Кросівки", category: "shoes" },
  i2: { ...belongingItemDocument, name: "Анорак", category: "outerwear" },
  i3: { ...belongingItemDocument, name: "Футболка", category: "everyday" },
  s1: stockItemDocument,
  e1: { ...belongingItemDocument, name: "Зарядка", module: "electronics", category: "chargers" },
};

describe("TripSectionViewModel", (): void => {
  afterEach((): void => {
    localStorage.clear();
  });

  it("показує позиції лише свого розділу зі статусом у вибраному списку, без стовпців запасів", (): void => {
    const test = createTestTrip();
    const vm = test.createSectionViewModel("clothes");
    test.load(
      { l1: tripListDocument, l2: { ...tripListDocument, name: "Гори" } },
      {
        l1_i1: tripEntryDocument("l1", "i1", { status: "packed" }),
        l2_i2: tripEntryDocument("l2", "i2"),
      },
      ITEMS,
    );
    test.selection.select("l1");

    const view = vm.getSnapshot();
    expect(view.texts.title).toBe(uk.belongings.sections.clothes);
    expect(view.content).toBe("table");
    expect(view.readOnly).toBe(false);
    expect(view.rows).toEqual([
      {
        id: "i2",
        name: "Анорак",
        categoryLabel: uk.categories.belongings.outerwear,
        categoryTone: "blue",
        taking: false,
        statusLabel: uk.trip.notTaking,
        toggleLabel: uk.trip.toggleTaking("Анорак"),
        outOfStock: null,
      },
      expect.objectContaining({ id: "i1", taking: true, statusLabel: uk.trip.taking }),
      expect.objectContaining({ id: "i3", taking: false }),
    ]);
    expect(Object.keys(view.rows[0] ?? {})).not.toContain("quantity");
  });

  it("назва, категорії й адреса порожнього розділу — з каталогу, зокрема після його зміни", (): void => {
    const test = createTestTrip();
    const vm = test.createSectionViewModel("pharmacy");
    test.load({ l1: tripListDocument }, {}, { s1: stockItemDocument });
    test.setSections(({ stocks }): Partial<CatalogSections> => ({
      stocks: stocks.map((section): CatalogSection => ({
        ...section,
        name: `${section.name} 2`,
        categories: section.categories.map((category): (typeof section.categories)[number] => ({
          ...category,
          hidden: category.id === "dressings",
        })),
      })),
    }));

    expect(vm.getSnapshot()).toMatchObject({
      texts: { title: "Аптечка 2", empty: uk.trip.sectionEmpty("Аптечка 2") },
      rows: [{ id: "s1", categoryLabel: "Інше", categoryTone: "neutral" }],
    });
    vm.openSource();
    expect(test.navigate).toHaveBeenCalledExactlyOnceWith("/stocks/pharmacy");
  });

  it("перейменування позиції одразу видно в розділі: ті самі позиції, а не копії", (): void => {
    const test = createTestTrip();
    const vm = test.createSectionViewModel("clothes");
    test.load({ l1: tripListDocument }, {}, { i1: belongingItemDocument });

    test.notify("items", { i1: { ...belongingItemDocument, name: "Кеди" } });

    expect(vm.getSnapshot().rows.map(({ name }): string => name)).toEqual(["Кеди"]);
  });

  it("позиція запасів зі статусом «немає» має позначку; підпис категорії — з її модуля", (): void => {
    const test = createTestTrip();
    const vm = test.createSectionViewModel("pharmacy");
    test.load(
      { l1: tripListDocument },
      {},
      { s1: stockItemDocument, s2: { ...stockItemDocument, name: "Бинт", status: "low" } },
    );

    expect(vm.getSnapshot().rows).toEqual([
      expect.objectContaining({ name: "Бинт", outOfStock: null }),
      expect.objectContaining({
        name: "Пластир",
        outOfStock: uk.trip.outOfStock,
        categoryLabel: uk.categories.pharmacy.dressings,
      }),
    ]);
  });

  it("сортування заголовками: категорія — у порядку розділу, статус — «Беремо» вище; повтор змінює напрям", (): void => {
    const test = createTestTrip();
    const vm = test.createSectionViewModel("clothes");
    test.load({ l1: tripListDocument }, { l1_i3: tripEntryDocument("l1", "i3") }, ITEMS);
    const names = (): string[] => vm.getSnapshot().rows.map(({ name }): string => name);

    vm.sortBy(Column.Status);
    expect(names()).toEqual(["Футболка", "Анорак", "Кросівки"]);

    vm.sortBy(Column.Status);
    expect(vm.getSnapshot().sortDirection).toBe(SortDirection.Descending);
    expect(names()).toEqual(["Анорак", "Кросівки", "Футболка"]);

    vm.sortBy(Column.Category);
    // «Верхній одяг», «Повсякденний», «Взуття» — порядок каталогу, а не абетка.
    expect(names()).toEqual(["Анорак", "Футболка", "Кросівки"]);
    expect(test.settings.state.getState()).toEqual({
      sortBy: Column.Category,
      sortDirection: SortDirection.Ascending,
    });
  });

  it("пошук за назвою знаходить позиції розділу", (): void => {
    const test = createTestTrip();
    const vm = test.createSectionViewModel("clothes");
    test.load({ l1: tripListDocument }, {}, ITEMS);

    vm.search.open();
    vm.search.change("фут");

    expect(vm.getSnapshot().search).toMatchObject({ matchIds: ["i3"], currentId: "i3" });
  });

  it("«Не беремо» → «Беремо» при одному активному списку одразу додає зі статусом «взяти» і кількістю 1", (): void => {
    const test = createTestTrip();
    const vm = test.createSectionViewModel("clothes");
    test.load({ l1: tripListDocument }, {}, ITEMS);

    vm.toggle("i1");

    expect(test.api.setEntries).toHaveBeenCalledWith("h1", [
      { listId: "l1", itemId: "i1", status: "toTake", quantity: 1, updatedBy: "u1" },
    ]);
    expect(vm.getSnapshot().remove).toBeNull();
    expect(vm.getSnapshot().add).toBeNull();
    expect(vm.getSnapshot().refused).toBeNull();
  });

  it("«Не беремо» → «Беремо» при кількох активних списках відкриває вибір списків, поки не ввімкнено «лише у вибраний»", (): void => {
    const test = createTestTrip();
    const vm = test.createSectionViewModel("clothes");
    test.load({ l1: tripListDocument, l2: { ...tripListDocument, name: "Гори" } }, {}, ITEMS);
    test.selection.select("l1");

    vm.toggle("i1");

    expect(test.api.setEntries).not.toHaveBeenCalled();
    expect(vm.getSnapshot().add).toEqual({
      itemId: "i1",
      title: uk.trip.addToListsOf("Кросівки"),
      lists: [
        { id: "l2", label: "Гори", inList: false, checked: false },
        { id: "l1", label: "Море", inList: false, checked: true },
      ],
      canAdd: true,
      quantity: 1,
    });

    vm.closeDialog();
    test.selection.setAddOnlyToSelected(true);
    vm.toggle("i1");

    expect(vm.getSnapshot().add).toBeNull();
    expect(test.api.setEntries).toHaveBeenCalledExactlyOnceWith("h1", [
      { listId: "l1", itemId: "i1", status: "toTake", quantity: 1, updatedBy: "u1" },
    ]);
  });

  it("відхилене store «Беремо» розділ пояснює, а наступна дія прибирає пояснення", (): void => {
    const test = createTestTrip();
    const vm = test.createSectionViewModel("clothes");
    test.load({ l1: tripListDocument }, {}, ITEMS);

    vm.toggle("gone");
    expect(test.api.setEntries).not.toHaveBeenCalled();
    expect(vm.getSnapshot().refused).toBe(uk.trip.refused);

    vm.toggle("i1");
    expect(vm.getSnapshot().refused).toBeNull();
  });

  it("«Беремо» → «Не беремо» лише після підтвердження; «ні» лишає позицію в списку", (): void => {
    const test = createTestTrip();
    const vm = test.createSectionViewModel("clothes");
    test.load({ l1: tripListDocument }, { l1_i1: tripEntryDocument("l1", "i1") }, ITEMS);

    vm.toggle("i1");
    expect(vm.getSnapshot().remove).toEqual({
      itemId: "i1",
      question: uk.trip.removeQuestion("Кросівки", "Море"),
    });
    expect(test.api.deleteEntry).not.toHaveBeenCalled();

    vm.closeDialog();
    expect(vm.getSnapshot().remove).toBeNull();
    expect(test.api.deleteEntry).not.toHaveBeenCalled();
    expect(vm.getSnapshot().rows.find(({ id }): boolean => id === "i1")?.taking).toBe(true);

    vm.toggle("i1");
    vm.confirmRemove();
    expect(test.api.deleteEntry).toHaveBeenCalledWith("h1", "l1_i1");
    expect(vm.getSnapshot().remove).toBeNull();
  });

  it("питання зникає, якщо позицію тим часом прибрала інша людина", (): void => {
    const test = createTestTrip();
    const vm = test.createSectionViewModel("clothes");
    test.load({ l1: tripListDocument }, { l1_i1: tripEntryDocument("l1", "i1") }, ITEMS);
    vm.toggle("i1");

    test.notify("entries", {});

    expect(vm.getSnapshot().remove).toBeNull();
  });

  it("питання не з'являється знову саме, коли позиція повернулася в список чи список — з архіву", (): void => {
    const test = createTestTrip();
    const vm = test.createSectionViewModel("clothes");
    const entries = { l1_i1: tripEntryDocument("l1", "i1") };
    test.load({ l1: tripListDocument }, entries, ITEMS);

    vm.toggle("i1");
    test.notify("entries", {});
    test.notify("entries", entries);
    expect(vm.getSnapshot().remove).toBeNull();

    vm.toggle("i1");
    test.notify("lists", { l1: archivedTripListDocument("2026-12-01T00:00:00Z") });
    test.notify("lists", { l1: tripListDocument });
    expect(vm.getSnapshot().remove).toBeNull();
    vm.confirmRemove();
    expect(test.api.deleteEntry).not.toHaveBeenCalled();
  });

  it("список питання видалила інша людина: питання закривається, з іншого списку нічого не прибирається", (): void => {
    const test = createTestTrip();
    const vm = test.createSectionViewModel("clothes");
    test.load(
      { l1: tripListDocument, l2: { ...tripListDocument, name: "Гори" } },
      { l1_i1: tripEntryDocument("l1", "i1"), l2_i1: tripEntryDocument("l2", "i1") },
      ITEMS,
    );
    test.selection.select("l1");
    vm.toggle("i1");
    expect(vm.getSnapshot().remove).not.toBeNull();

    test.notify("lists", { l2: { ...tripListDocument, name: "Гори" } });

    expect(vm.getSnapshot().remove).toBeNull();
    vm.confirmRemove();
    expect(test.api.deleteEntry).not.toHaveBeenCalled();
  });

  it("«Додати в списки» до видаленої позиції закривається й не з'являється, коли вона повернулася", (): void => {
    const test = createTestTrip();
    const vm = test.createSectionViewModel("clothes");
    test.load({ l1: tripListDocument }, {}, ITEMS);

    vm.openAdd("i1");
    test.notify("items", { i2: ITEMS.i2 });
    expect(vm.getSnapshot().add).toBeNull();

    test.notify("items", ITEMS);
    expect(vm.getSnapshot().add).toBeNull();
  });

  it("в архівному списку статуси лише для перегляду; «Додати в списки» — лише активні списки", (): void => {
    const test = createTestTrip();
    const vm = test.createSectionViewModel("clothes");
    test.load(
      { l1: tripListDocument, a1: archivedTripListDocument("2026-12-01T00:00:00Z") },
      { a1_i1: tripEntryDocument("a1", "i1") },
      ITEMS,
    );
    test.selection.select("a1");

    expect(vm.getSnapshot().readOnly).toBe(true);
    vm.toggle("i1");
    vm.toggle("i2");
    expect(vm.getSnapshot().remove).toBeNull();
    expect(test.api.setEntries).not.toHaveBeenCalled();
    expect(test.api.deleteEntry).not.toHaveBeenCalled();

    vm.openAdd("i1");
    expect(vm.getSnapshot().add).toEqual({
      itemId: "i1",
      title: uk.trip.addToListsOf("Кросівки"),
      lists: [{ id: "l1", label: "Море", inList: false, checked: false }],
      canAdd: true,
      quantity: 1,
    });
  });

  it("«Додати в списки»: вибраний список відмічено, наявні записи не змінюються, один batch", (): void => {
    const test = createTestTrip();
    const vm = test.createSectionViewModel("clothes");
    test.load(
      {
        l1: tripListDocument,
        l2: { ...tripListDocument, name: "Гори" },
        l3: { ...tripListDocument, name: "Ліс" },
      },
      { l3_i1: tripEntryDocument("l3", "i1", { status: "packed", quantity: 4 }) },
      ITEMS,
    );
    test.selection.select("l1");
    vm.openAdd("i1");

    expect(vm.getSnapshot().add?.lists).toEqual([
      { id: "l2", label: "Гори", inList: false, checked: false },
      { id: "l3", label: uk.trip.alreadyInList("Ліс"), inList: true, checked: true },
      { id: "l1", label: "Море", inList: false, checked: true },
    ]);

    expect(vm.addToLists(["l1", "l2", "l3"], "2")).toBeNull();

    expect(test.api.setEntries).toHaveBeenCalledTimes(1);
    expect(test.api.setEntries).toHaveBeenCalledWith("h1", [
      { listId: "l2", itemId: "i1", status: "toTake", quantity: 2, updatedBy: "u1" },
      { listId: "l1", itemId: "i1", status: "toTake", quantity: 2, updatedBy: "u1" },
    ]);
    expect(vm.getSnapshot().add).toBeNull();
  });

  it("«Додати в списки» перевіряє кількість і вибір списків і лишає вікно відкритим", (): void => {
    const test = createTestTrip();
    const vm = test.createSectionViewModel("clothes");
    test.load({ l1: tripListDocument }, { l1_i2: tripEntryDocument("l1", "i2") }, ITEMS);

    vm.openAdd("i1");
    expect(vm.addToLists(["l1"], "0")).toBe(QUANTITY_INVALID);
    expect(vm.addToLists(["l1"], "1,5")).toBe(QUANTITY_INVALID);
    expect(vm.addToLists(["l1"], String(TRIP_ENTRY_QUANTITY_MAX + 1))).toBe(QUANTITY_INVALID);
    expect(vm.addToLists([], "1")).toBe(uk.trip.listsRequired);
    vm.openAdd("i2");
    expect(vm.getSnapshot().add?.canAdd).toBe(false);
    expect(vm.addToLists(["l1"], "1")).toBe(uk.trip.listsRequired);

    expect(test.api.setEntries).not.toHaveBeenCalled();
    expect(vm.getSnapshot().add?.itemId).toBe("i2");
  });

  it("порожній розділ веде туди, де такі позиції додають", (): void => {
    const test = createTestTrip();
    const vm = test.createSectionViewModel("toys");
    test.load({ l1: tripListDocument }, {}, ITEMS);

    expect(vm.getSnapshot()).toMatchObject({ content: "empty", search: null });
    expect(vm.getSnapshot().texts.empty).toBe(uk.trip.sectionEmpty(uk.belongings.sections.toys));

    vm.openSource();
    expect(test.navigate).toHaveBeenCalledWith("/belongings/toys");
  });
});
