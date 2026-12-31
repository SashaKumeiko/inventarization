import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Column, SortDirection } from "../../../../shared/consts/tableSort.ts";
import { SERVER_ANSWER_TIMEOUT_MS } from "../../../../shared/consts/timeouts.ts";
import { uk } from "../../../../shared/i18n/uk.ts";
import type { BelongingsSectionView } from "../../types/sectionView.ts";
import { BelongingsSectionViewModel } from "../BelongingsSectionViewModel.ts";
import {
  belongingDocument,
  createTestBelongingsSection,
  hideCategory,
  OWN_CATEGORY_ID,
  OWN_SECTION_ID,
  ownSection,
  patchSection,
  stockDocument,
} from "./testBelongingsSection.ts";

describe("BelongingsSectionViewModel", (): void => {
  let test: ReturnType<typeof createTestBelongingsSection>;
  let vm: BelongingsSectionViewModel;
  const names = (): string[] => vm.getSnapshot().rows.map((row): string => row.name);

  const view = (section?: string): BelongingsSectionView =>
    test.createViewModel(section).getSnapshot();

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
    expect(view(section).redirect).toBe("/belongings/clothes");
  });

  it("без мережі, коли в кеші лише запаси, — пояснення, а не порожній розділ", (): void => {
    test.connectivity.setState({ online: false });
    test.notify({ i1: stockDocument }, true);

    expect(vm.getSnapshot().content).toBe("offline");
  });

  describe("розділ з каталогу (ADR-039)", (): void => {
    it("назва, категорії й кольори власного розділу; зміни видно на відкритому екрані", (): void => {
      test.setSections((sections): typeof sections => [...sections, ownSection]);
      test.notify({
        b1: { ...belongingDocument, name: "Абетка", module: OWN_SECTION_ID, category: "other" },
        b2: {
          ...belongingDocument,
          name: "Колобок",
          module: OWN_SECTION_ID,
          category: OWN_CATEGORY_ID,
        },
      });
      const own = test.createViewModel(OWN_SECTION_ID);

      expect(own.getSnapshot()).toMatchObject({
        redirect: null,
        texts: { title: "Книжки" },
        hasSection: true,
        defaultCategory: OWN_CATEGORY_ID,
        rows: [
          { id: "b1", categoryLabel: "Інше", categoryTone: "neutral" },
          { id: "b2", categoryLabel: "Дитячі", categoryTone: "plum" },
        ],
      });

      test.setSections(patchSection(OWN_SECTION_ID, { name: "Бібліотека" }));
      expect(own.getSnapshot().texts).toMatchObject({
        title: "Бібліотека",
        documentTitle: uk.belongings.documentTitle("Бібліотека"),
      });
    });

    it("невідома й прихована категорії — «Інше» нейтральним кольором і разом із ним у сортуванні", (): void => {
      test.setSections(hideCategory("clothes", "sport"));
      test.notify({
        b1: { ...belongingDocument, name: "Гантелі", category: "sport" },
        b2: { ...belongingDocument, name: "Кеди", category: "shoes" },
        b3: { ...belongingDocument, name: "Анорак", category: "unknown" },
        b4: { ...belongingDocument, name: "Вишиванка", category: "other" },
      });
      vm.sortBy(Column.Category);

      const other = { categoryLabel: uk.categories.belongings.other, categoryTone: "neutral" };
      expect(vm.getSnapshot().rows).toEqual([
        {
          id: "b2",
          name: "Кеди",
          categoryLabel: uk.categories.belongings.shoes,
          categoryTone: "blue",
        },
        { id: "b3", name: "Анорак", ...other },
        { id: "b4", name: "Вишиванка", ...other },
        { id: "b1", name: "Гантелі", ...other },
      ]);
    });

    it("без розділу й з прихованим — на перший видимий за порядком каталогу", (): void => {
      test.setSections((sections): typeof sections => [
        ownSection,
        ...patchSection("toys", { hidden: true })(sections),
      ]);
      expect(view().redirect).toBe(`/belongings/${OWN_SECTION_ID}`);
      expect(view("toys").redirect).toBe(`/belongings/${OWN_SECTION_ID}`);
      expect(view("clothes").redirect).toBeNull();
    });

    it("каталог завантажується: вбудований розділ не чекає, невідомий — лоадер без переходу, а далі власний розділ", (): void => {
      test.catalog.setState({ loading: true });
      test.notify({});
      expect(vm.getSnapshot()).toMatchObject({
        redirect: null,
        content: "empty",
        hasSection: true,
      });

      const own = test.createViewModel(OWN_SECTION_ID);
      expect(own.getSnapshot()).toMatchObject({
        redirect: null,
        content: "loading",
        hasSection: false,
        rows: [],
        texts: { title: uk.menu.belongings },
      });

      test.setSections((sections): typeof sections => [...sections, ownSection]);
      expect(own.getSnapshot()).toMatchObject({ content: "empty", texts: { title: "Книжки" } });
    });

    it("каталог завантажується: адреса без розділу чекає й веде на перший розділ користувача", (): void => {
      test.catalog.setState({ loading: true });
      const start = test.createViewModel(undefined);
      expect(start.getSnapshot()).toMatchObject({
        redirect: null,
        content: "loading",
        hasSection: false,
      });

      test.setSections((sections): typeof sections => [ownSection, ...sections]);
      test.catalog.setState({ loading: false });
      expect(start.getSnapshot().redirect).toBe(`/belongings/${OWN_SECTION_ID}`);
    });

    it.each([undefined, OWN_SECTION_ID])(
      "каталог не завантажився — адреса з розділом %s веде на перший типовий",
      (section): void => {
        test.catalog.setState({ loading: true });
        const waiting = test.createViewModel(section);

        test.catalog.setState({ loading: false, loadFailed: true });

        expect(waiting.getSnapshot().redirect).toBe("/belongings/clothes");
      },
    );

    it("усі розділи приховано — пояснення без переходу, «+» і запису", async (): Promise<void> => {
      test.setSections((sections): typeof sections =>
        sections.map((section): (typeof sections)[number] => ({ ...section, hidden: true })),
      );

      for (const current of [vm, test.createViewModel(undefined)]) {
        expect(current.getSnapshot()).toMatchObject({
          redirect: null,
          content: "noSections",
          hasSection: false,
          texts: { noSections: uk.belongings.noSections },
        });
      }
      await vm.add({ name: "Кеди", category: "shoes" });
      expect(test.add).not.toHaveBeenCalled();
    });
  });
});
