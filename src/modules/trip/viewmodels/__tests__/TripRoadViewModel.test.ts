import { Car, HeartPulse, Package, Shirt } from "lucide-react";
import { afterEach, describe, expect, it } from "vitest";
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

const ITEMS = {
  i1: { ...belongingItemDocument, name: "Кросівки", category: "shoes" },
  i2: { ...belongingItemDocument, name: "Анорак", category: "outerwear" },
  s1: stockItemDocument,
};

/** Два активні списки: «Море» (`l1`, вибраний) і «Гори» (`l2`) з тими самими позиціями. */
function loadTwoLists(): ReturnType<typeof createTestTrip> {
  const test = createTestTrip();
  test.load(
    { l1: tripListDocument, l2: { ...tripListDocument, name: "Гори" } },
    {
      l1_i1: tripEntryDocument("l1", "i1", { status: "packed", quantity: 2 }),
      l1_i2: tripEntryDocument("l1", "i2"),
      l1_s1: tripEntryDocument("l1", "s1", { quantity: 3 }),
      l2_i1: tripEntryDocument("l2", "i1", { status: "packed" }),
    },
    ITEMS,
  );
  test.selection.select("l1");
  return test;
}

const hide = (section: CatalogSection): CatalogSection => ({ ...section, hidden: true });

/** Id позицій у порядку таблиці. */
const itemIds = (
  vm: ReturnType<ReturnType<typeof createTestTrip>["createRoadViewModel"]>,
): string[] => vm.getSnapshot().rows.map(({ itemId }): string => itemId);

describe("TripRoadViewModel", (): void => {
  afterEach((): void => {
    localStorage.clear();
  });

  it("усі позиції вибраного списку: «Взяти» зверху, далі за назвою; категорія, кількість, розділ", (): void => {
    const test = loadTwoLists();
    const view = test.createRoadViewModel().getSnapshot();

    expect(view.content).toBe("table");
    expect(view.readOnly).toBe(false);
    expect(view.rows).toEqual([
      {
        id: "l1_i2",
        listId: "l1",
        itemId: "i2",
        name: "Анорак",
        categoryLabel: uk.categories.belongings.outerwear,
        categoryTone: "blue",
        packed: false,
        packedLabel: uk.trip.togglePacked("Анорак"),
        quantity: 1,
        quantityText: "1",
        section: { id: "clothes", label: uk.belongings.sections.clothes, icon: Shirt },
        removeLabel: uk.trip.removeFromList("Анорак"),
      },
      expect.objectContaining({
        id: "l1_s1",
        packed: false,
        quantity: 3,
        section: { id: "pharmacy", label: uk.nav.pharmacy, icon: HeartPulse },
        categoryLabel: uk.categories.pharmacy.dressings,
        categoryTone: "violet",
      }),
      expect.objectContaining({ id: "l1_i1", packed: true, quantity: 2 }),
    ]);
    expect(view.clear).toEqual({ enabled: true, hint: null });
  });

  it("чекбокс міняє «Взяти» ↔ «У валізі» лише у вибраному списку", (): void => {
    const test = loadTwoLists();
    const vm = test.createRoadViewModel();

    vm.togglePacked("i2", true);
    expect(test.api.updateEntry).toHaveBeenLastCalledWith(
      "h1",
      "l1_i2",
      { status: "packed" },
      "u1",
    );

    vm.togglePacked("i1", false);
    expect(test.api.updateEntry).toHaveBeenLastCalledWith(
      "h1",
      "l1_i1",
      { status: "toTake" },
      "u1",
    );
    expect(test.api.updateEntry).toHaveBeenCalledTimes(2);
  });

  it("зміна від іншої людини одразу видно: відмічена позиція йде вниз", (): void => {
    const test = loadTwoLists();
    const vm = test.createRoadViewModel();

    test.notify("entries", {
      l1_i1: tripEntryDocument("l1", "i1", { status: "packed" }),
      l1_i2: tripEntryDocument("l1", "i2", { status: "packed" }),
      l1_s1: tripEntryDocument("l1", "s1"),
    });

    expect(vm.getSnapshot().rows.map(({ id }): string => id)).toEqual(["l1_s1", "l1_i2", "l1_i1"]);
  });

  it("кількість — ціле від 1 до межі; змінюється лише в поточному списку", (): void => {
    const test = loadTwoLists();
    const vm = test.createRoadViewModel();
    const invalid = uk.trip.quantityInvalid(formatQuantity(TRIP_ENTRY_QUANTITY_MAX));

    expect(vm.saveQuantity("l1", "i1", "0")).toBe(invalid);
    expect(vm.saveQuantity("l1", "i1", "1,5")).toBe(invalid);
    expect(vm.saveQuantity("l1", "i1", "")).toBe(invalid);
    expect(vm.saveQuantity("l1", "i1", String(TRIP_ENTRY_QUANTITY_MAX + 1))).toBe(invalid);
    expect(vm.saveQuantity("l1", "i1", " 2 ")).toBeNull();
    expect(test.api.updateEntry).not.toHaveBeenCalled();

    expect(vm.saveQuantity("l1", "i1", "4")).toBeNull();
    expect(test.api.updateEntry).toHaveBeenCalledExactlyOnceWith(
      "h1",
      "l1_i1",
      { quantity: 4 },
      "u1",
    );
  });

  it("список видалили, поки кількість редагують: чернетка не пишеться в список, вибраний замість нього", (): void => {
    const test = loadTwoLists();
    const vm = test.createRoadViewModel();

    test.notify("lists", { l2: { ...tripListDocument, name: "Гори" } });
    expect(vm.getSnapshot().rows.map(({ id }): string => id)).toEqual(["l2_i1"]);

    expect(vm.saveQuantity("l1", "i1", "5")).toBe(uk.trip.refused);
    expect(test.api.updateEntry).not.toHaveBeenCalled();
  });

  it("список заархівували чи вибрали інший, поки кількість редагують: нічого не пишеться", (): void => {
    const test = loadTwoLists();
    const vm = test.createRoadViewModel();

    test.selection.select("l2");
    expect(vm.saveQuantity("l1", "i1", "5")).toBe(uk.trip.refused);

    test.selection.select("l1");
    test.notify("lists", {
      l1: archivedTripListDocument("2026-12-01T00:00:00Z"),
      l2: { ...tripListDocument, name: "Гори" },
    });
    expect(vm.saveQuantity("l1", "i1", "5")).toBe(uk.trip.refused);
    expect(test.api.updateEntry).not.toHaveBeenCalled();
  });

  it("«Прибрати зі списку» — лише після «Точно не беремо?»; скасування нічого не змінює", (): void => {
    const test = loadTwoLists();
    const vm = test.createRoadViewModel();

    vm.requestRemove("i1");
    expect(vm.getSnapshot().remove).toEqual({
      itemId: "i1",
      question: uk.trip.removeQuestion("Кросівки", "Море"),
    });
    vm.closeDialog();
    expect(vm.getSnapshot().remove).toBeNull();
    vm.confirmRemove();
    expect(test.api.deleteEntry).not.toHaveBeenCalled();

    vm.requestRemove("i1");
    vm.confirmRemove();
    expect(test.api.deleteEntry).toHaveBeenCalledExactlyOnceWith("h1", "l1_i1");
    expect(vm.getSnapshot().remove).toBeNull();
  });

  it("«Очистити» знімає відмітки лише в поточному списку одним batch; скасування нічого не змінює", (): void => {
    const test = loadTwoLists();
    const vm = test.createRoadViewModel();

    vm.requestClear();
    expect(vm.getSnapshot().confirmClear).toEqual({ question: uk.trip.clearQuestion("Море") });
    vm.closeDialog();
    vm.confirmClear();
    expect(test.api.setEntriesStatus).not.toHaveBeenCalled();

    vm.requestClear();
    vm.confirmClear();
    expect(test.api.setEntriesStatus).toHaveBeenCalledExactlyOnceWith(
      "h1",
      ["l1_i1"],
      "toTake",
      "u1",
    );
    expect(test.api.updateEntry).not.toHaveBeenCalled();
    expect(test.api.deleteEntry).not.toHaveBeenCalled();
    expect(vm.getSnapshot().confirmClear).toBeNull();
  });

  it("«Очистити» неактивне, коли нічого не відмічено", (): void => {
    const test = createTestTrip();
    test.load({ l1: tripListDocument }, { l1_i1: tripEntryDocument("l1", "i1") });
    const vm = test.createRoadViewModel();

    expect(vm.getSnapshot().clear).toEqual({ enabled: false, hint: uk.trip.clearNothingHint });
  });

  it("архівний список лише для перегляду: дії нічого не пишуть", (): void => {
    const test = createTestTrip();
    test.load(
      { a1: archivedTripListDocument("2026-12-01T00:00:00Z") },
      { a1_i1: tripEntryDocument("a1", "i1", { status: "packed" }) },
    );
    test.selection.select("a1");
    const vm = test.createRoadViewModel();

    expect(vm.getSnapshot()).toMatchObject({
      content: "table",
      readOnly: true,
      clear: { enabled: false, hint: uk.trip.archivedHint },
    });
    vm.togglePacked("i1", false);
    vm.requestRemove("i1");
    vm.requestClear();
    expect(vm.getSnapshot()).toMatchObject({ remove: null, confirmClear: null });
    vm.confirmRemove();
    vm.confirmClear();
    expect(vm.saveQuantity("a1", "i1", "3")).toBe(uk.trip.refused);
    expect(test.api.updateEntry).not.toHaveBeenCalled();
    expect(test.api.deleteEntry).not.toHaveBeenCalled();
    expect(test.api.setEntriesStatus).not.toHaveBeenCalled();
  });

  it("список видалила інша людина, поки питання відкрите: питання зникає, інший список не змінюється", (): void => {
    const test = loadTwoLists();
    const vm = test.createRoadViewModel();
    vm.requestRemove("i1");

    test.notify("lists", { l2: { ...tripListDocument, name: "Гори" } });
    expect(vm.getSnapshot().remove).toBeNull();
    vm.confirmRemove();

    vm.requestClear();
    test.notify("lists", {});
    test.notify("lists", { l2: { ...tripListDocument, name: "Гори" } });
    vm.confirmClear();

    expect(test.api.deleteEntry).not.toHaveBeenCalled();
    expect(test.api.setEntriesStatus).not.toHaveBeenCalled();
  });

  it("питання не з'являється знову, коли список повернувся", (): void => {
    const test = loadTwoLists();
    const vm = test.createRoadViewModel();
    vm.requestClear();

    test.selection.select("l2");
    test.selection.select("l1");

    expect(vm.getSnapshot().confirmClear).toBeNull();
  });

  it("порожній список пропонує перейти до першого розділу з позиціями", (): void => {
    const test = createTestTrip();
    test.load({ l1: tripListDocument });
    const vm = test.createRoadViewModel();

    expect(vm.getSnapshot()).toMatchObject({ content: "empty", search: null, rows: [] });
    vm.addItems();
    expect(test.navigate).toHaveBeenCalledWith("/trip/clothes");
    expect(vm.getSnapshot().texts.empty).toBe(uk.trip.roadEmpty);
  });

  it("видимих розділів немає: порожній список лише пояснює, без «Додати речі»", (): void => {
    const test = createTestTrip();
    test.load({ l1: tripListDocument });
    const vm = test.createRoadViewModel();
    expect(vm.getSnapshot().addItems).toBe(uk.trip.addItems);

    test.setSections(({ belongings, stocks }): CatalogSections => ({
      belongings: belongings.map(hide),
      stocks: stocks.map(hide),
    }));

    expect(vm.getSnapshot()).toMatchObject({ content: "empty", readOnly: false, addItems: null });
    vm.addItems();
    expect(test.navigate).not.toHaveBeenCalled();
  });

  it("порожній архівний список — лише пояснення, без пропозиції йти до розділів", (): void => {
    const test = createTestTrip();
    test.load({ a1: archivedTripListDocument("2026-12-01T00:00:00Z") });
    test.selection.select("a1");

    expect(test.createRoadViewModel().getSnapshot()).toMatchObject({
      content: "empty",
      readOnly: true,
      addItems: null,
      texts: { empty: uk.trip.roadEmptyArchived },
    });
  });

  it("типове сортування — за статусом: «Взяти» зверху, у групі за назвою", (): void => {
    const test = loadTwoLists();
    const view = test.createRoadViewModel().getSnapshot();

    expect(view).toMatchObject({ sortBy: "status", sortDirection: "ascending" });
    expect(view.rows.map(({ id }): string => id)).toEqual(["l1_i2", "l1_s1", "l1_i1"]);
  });

  it("дотик до заголовка сортує за стовпцем, повторний — змінює напрям; вибір зберігається", (): void => {
    const test = loadTwoLists();
    const vm = test.createRoadViewModel();
    const ids = (): readonly string[] => vm.getSnapshot().rows.map(({ id }): string => id);

    vm.sortBy("quantity");
    expect(vm.getSnapshot()).toMatchObject({ sortBy: "quantity", sortDirection: "ascending" });
    expect(ids()).toEqual(["l1_i2", "l1_i1", "l1_s1"]);

    vm.sortBy("quantity");
    expect(vm.getSnapshot().sortDirection).toBe("descending");
    expect(ids()).toEqual(["l1_s1", "l1_i1", "l1_i2"]);

    vm.sortBy("status");
    expect(vm.getSnapshot().sortDirection).toBe("ascending");
    vm.sortBy("status");
    expect(ids()).toEqual(["l1_i1", "l1_i2", "l1_s1"]);

    vm.sortBy("module");
    expect(ids()).toEqual(["l1_i2", "l1_i1", "l1_s1"]);

    expect(test.createRoadViewModel().getSnapshot().sortBy).toBe("module");
    expect(test.settings.state.getState().sortBy).toBe("name");
  });

  describe("розділ позиції з каталогу", (): void => {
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

    /** Речі, аптечка й позиція власного розділу запасів, якого каталог ще не знає. */
    function loadOwn(): ReturnType<typeof createTestTrip> {
      const test = createTestTrip();
      test.load(
        { l1: tripListDocument },
        {
          l1_g1: tripEntryDocument("l1", "g1"),
          l1_i1: tripEntryDocument("l1", "i1"),
          l1_s1: tripEntryDocument("l1", "s1"),
        },
        {
          ...ITEMS,
          g1: {
            ...stockItemDocument,
            name: "Аптечка в авто",
            module: own.id,
            category: "Tools000000000000000",
          },
        },
      );
      return test;
    }

    it("невідомий — «Інше» з коробкою, у кінці; коли каталог його дізнався — назва, іконка й місце", (): void => {
      const test = loadOwn();
      const vm = test.createRoadViewModel();
      vm.sortBy("module");

      expect(itemIds(vm)).toEqual(["i1", "s1", "g1"]);
      expect(vm.getSnapshot().rows[2]).toMatchObject({
        section: { id: own.id, label: "Інше", icon: Package },
        categoryLabel: "Інше",
        categoryTone: "neutral",
      });

      test.setSections(({ stocks }): Partial<CatalogSections> => ({ stocks: [own, ...stocks] }));

      expect(itemIds(vm)).toEqual(["i1", "g1", "s1"]);
      expect(vm.getSnapshot().rows[1]).toMatchObject({
        section: { label: "Гараж", icon: Car },
        categoryLabel: "Інструменти",
        categoryTone: "brown",
      });
    });

    it("за категорією — розділ за розділом у порядку каталогу, невідомий розділ — у кінці", (): void => {
      const test = createTestTrip();
      const items = {
        g1: { ...stockItemDocument, name: "Автоаптечка", module: own.id },
        s1: { ...stockItemDocument, name: "Вітамін C", category: "vitamins" },
        s2: { ...stockItemDocument, name: "Анальгін", category: "pain" },
        i1: { ...ITEMS.i1, name: "Чоботи" },
        i2: { ...ITEMS.i2, name: "Шуба" },
        i3: { ...ITEMS.i1, name: "Берет", category: "unknown" },
      };
      test.load(
        { l1: tripListDocument },
        Object.fromEntries(
          Object.keys(items).map((id): [string, unknown] => [
            `l1_${id}`,
            tripEntryDocument("l1", id),
          ]),
        ),
        items,
      );
      const vm = test.createRoadViewModel();

      vm.sortBy("category");
      expect(itemIds(vm)).toEqual(["i2", "i1", "i3", "s2", "s1", "g1"]);

      vm.sortBy("category");
      expect(itemIds(vm)).toEqual(["g1", "s1", "s2", "i3", "i1", "i2"]);
    });

    it("прихований — рядок лишається з назвою й іконкою; «Додати речі» його оминає", (): void => {
      const test = loadOwn();
      const vm = test.createRoadViewModel();
      test.setSections(({ belongings }): Partial<CatalogSections> => ({
        belongings: belongings.map((section): CatalogSection =>
          section.id === "clothes" ? { ...section, name: "Гардероб", hidden: true } : section,
        ),
      }));

      expect(vm.getSnapshot().rows.find(({ itemId }): boolean => itemId === "i1")).toMatchObject({
        section: { id: "clothes", label: "Гардероб", icon: Shirt },
        categoryLabel: uk.categories.belongings.shoes,
      });
      vm.addItems();
      expect(test.navigate).toHaveBeenCalledExactlyOnceWith("/trip/hygiene");
    });
  });

  it("пошук за назвою — серед рядків у порядку таблиці", (): void => {
    const test = loadTwoLists();
    const vm = test.createRoadViewModel();

    vm.search.open();
    vm.search.change("кро");

    expect(vm.getSnapshot().search).toMatchObject({ matchIds: ["l1_i1"], currentId: "l1_i1" });
  });

  it("перемикач «Додавати лише у вибраний список» зберігається у TripSelectionStore", (): void => {
    const test = loadTwoLists();
    const vm = test.createRoadViewModel();

    expect(vm.getSnapshot().addOnlyToSelected).toBe(false);
    vm.setAddOnlyToSelected(true);

    expect(vm.getSnapshot().addOnlyToSelected).toBe(true);
    expect(test.selection.state.getState().addOnlyToSelected).toBe(true);
  });
});
