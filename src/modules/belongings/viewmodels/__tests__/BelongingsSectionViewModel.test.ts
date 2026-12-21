import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Column, SortDirection } from "../../../../shared/consts/tableSort.ts";
import { SERVER_ANSWER_TIMEOUT_MS } from "../../../../shared/consts/timeouts.ts";
import { uk } from "../../../../shared/i18n/uk.ts";
import { BELONGINGS_START_PATH } from "../../consts/paths.ts";
import { BelongingsSectionViewModel } from "../BelongingsSectionViewModel.ts";
import { belongingDocument, createTestBelongingsSection } from "./testBelongingsSection.ts";

describe("BelongingsSectionViewModel", (): void => {
  let test: ReturnType<typeof createTestBelongingsSection>;
  let vm: BelongingsSectionViewModel;
  const names = (): string[] => vm.getSnapshot().rows.map((row): string => row.name);

  beforeEach((): void => {
    vi.useFakeTimers();
    vi.spyOn(console, "error").mockImplementation((): void => {});
    test = createTestBelongingsSection();
    vm = test.createViewModel("clothes");
  });

  afterEach((): void => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("показує лише речі свого розділу з підписом і кольором категорії", (): void => {
    test.notify({
      b1: { ...belongingDocument, name: "Куртка", category: "outerwear" },
      b2: { ...belongingDocument, name: "Зарядка", module: "electronics", category: "chargers" },
      b3: { ...belongingDocument, name: "Кеди", category: "other" },
    });

    expect(vm.getSnapshot()).toMatchObject({
      redirect: null,
      content: "table",
      texts: {
        title: uk.belongings.sections.clothes,
        documentTitle: uk.belongings.documentTitle(uk.belongings.sections.clothes),
      },
      rows: [
        {
          id: "b3",
          name: "Кеди",
          categoryLabel: uk.categories.belongings.other,
          categoryTone: "neutral",
        },
        { id: "b1", name: "Куртка", categoryLabel: uk.categories.belongings.outerwear },
      ],
    });
    expect(
      test
        .createViewModel("electronics")
        .getSnapshot()
        .rows.map(({ id }): string => id),
    ).toEqual(["b2"]);
  });

  it("сортує за назвою й за категорією в порядку розділу; повторний дотик міняє напрям", (): void => {
    test.notify({
      b1: { ...belongingDocument, name: "Кросівки", category: "shoes" },
      b2: { ...belongingDocument, name: "Футболка", category: "everyday" },
      b3: { ...belongingDocument, name: "Анорак", category: "outerwear" },
    });
    expect(vm.getSnapshot()).toMatchObject({
      sortBy: Column.Name,
      sortDirection: SortDirection.Ascending,
    });
    expect(names()).toEqual(["Анорак", "Кросівки", "Футболка"]);

    vm.sortBy(Column.Name);
    expect(names()).toEqual(["Футболка", "Кросівки", "Анорак"]);

    // Категорії — у порядку Q-23 (верхній одяг, повсякденний, …, взуття), а не за абеткою.
    vm.sortBy(Column.Category);
    expect(vm.getSnapshot().sortDirection).toBe(SortDirection.Ascending);
    expect(names()).toEqual(["Анорак", "Футболка", "Кросівки"]);

    vm.sortBy(Column.Category);
    expect(names()).toEqual(["Кросівки", "Футболка", "Анорак"]);
  });

  it("сортування спільне для розділів і зберігається на телефоні", (): void => {
    vm.sortBy(Column.Category);

    expect(test.createViewModel("toys").getSnapshot().sortBy).toBe(Column.Category);
    expect(localStorage.getItem("belongings.listSettings")).toContain(Column.Category);
  });

  it("за однакової категорії — за назвою", (): void => {
    test.notify({
      b1: { ...belongingDocument, name: "Светр", category: "everyday" },
      b2: { ...belongingDocument, name: "Джинси", category: "everyday" },
    });
    vm.sortBy(Column.Category);

    expect(names()).toEqual(["Джинси", "Светр"]);
  });

  it("пошук прокручує до збігу серед рядків розділу в порядку таблиці", (): void => {
    test.notify({
      b1: { ...belongingDocument, name: "Шапка зимова" },
      b2: { ...belongingDocument, name: "Шапка літня" },
      b3: { ...belongingDocument, name: "Шарф" },
      b4: { ...belongingDocument, name: "Шапка дитяча", module: "toys", category: "plush" },
    });
    vm.search.open();
    vm.search.change("шапка");

    expect(vm.getSnapshot().search).toMatchObject({
      expanded: true,
      matchIds: ["b1", "b2"],
      currentId: "b1",
      counter: uk.search.counter(1, 2),
    });
    vm.search.next();
    expect(vm.getSnapshot().search?.currentId).toBe("b2");
  });

  it("порожній розділ — текст із назвою розділу, без пошуку", (): void => {
    test.notify({ b1: { ...belongingDocument, module: "toys", category: "plush" } });

    expect(vm.getSnapshot()).toMatchObject({
      content: "empty",
      search: null,
      texts: { empty: uk.belongings.emptyMessage(uk.belongings.sections.clothes) },
    });
  });

  it("поки речей немає — завантаження; без відповіді сервера — помилка з повтором", (): void => {
    expect(vm.getSnapshot()).toMatchObject({ content: "loading", loadError: null });

    vi.advanceTimersByTime(SERVER_ANSWER_TIMEOUT_MS);

    expect(vm.getSnapshot()).toMatchObject({ content: null, loadError: uk.belongings.loadFailed });
    vm.retry();
    expect(test.subscribe).toHaveBeenCalledTimes(2);
    expect(vm.getSnapshot()).toMatchObject({ content: "loading", loadError: null });
  });

  it("без мережі й без кешу — пояснення замість помилки", (): void => {
    test.connectivity.setState({ online: false });
    test.notify({}, true);

    expect(vm.getSnapshot()).toMatchObject({
      content: "offline",
      loadError: null,
      texts: { offline: uk.belongings.offlineMessage },
    });
  });

  it.each([undefined, "unknown"])("адреса з розділом %s веде на перший розділ", (section): void => {
    expect(test.createViewModel(section).getSnapshot().redirect).toBe(BELONGINGS_START_PATH);
  });
});
