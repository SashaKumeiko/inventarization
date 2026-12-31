import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Column, SortDirection } from "../../../../shared/consts/tableSort.ts";
import { SERVER_ANSWER_TIMEOUT_MS } from "../../../../shared/consts/timeouts.ts";
import { uk } from "../../../../shared/i18n/uk.ts";
import type { CatalogSection } from "../../../catalog/index.ts";
import type { ItemEditorInput } from "../../../../shared/types/itemChanges.ts";
import type { StocksSectionView } from "../../types/sectionView.ts";
import {
  belongingDocument,
  createTestStocksSection,
  itemDocument,
  withoutKitchen,
} from "./testStocksSection.ts";

const bread = { ...itemDocument, name: "Хліб", module: "groceries", category: "bread" };
const pills = { ...itemDocument, name: "Пігулки", module: "pharmacy", category: "pain" };

const OWN_SECTION_ID = "Garage00000000000000";

// Розділи над одним store: що в кожного своє, а що спільне. Таблиця, форма й картка одного
// розділу — у StocksSectionViewModel.test.ts.
describe("розділи «Запасів»", (): void => {
  let test: ReturnType<typeof createTestStocksSection>;
  const view = (section: string): StocksSectionView => test.createViewModel(section).getSnapshot();
  const names = (section: string): string[] => view(section).rows.map(({ name }): string => name);

  /** Змінює один розділ каталогу. */
  const patchSection = (id: string, changes: Partial<CatalogSection>): void =>
    test.setSections((sections): readonly CatalogSection[] =>
      sections.map((section): CatalogSection =>
        section.id === id ? { ...section, ...changes } : section,
      ),
    );

  beforeEach((): void => {
    vi.useFakeTimers();
    vi.spyOn(console, "error").mockImplementation((): void => {});
    test = createTestStocksSection();
  });

  afterEach((): void => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it.each([
    {
      section: "groceries",
      title: "Продукти",
      documentTitle: "Продукти · Домашні запаси",
      emptyMessage: "Продуктів ще немає. Додайте першу позицію.",
      category: "produce",
    },
    {
      section: "chemicals",
      title: "Побутова хімія",
      documentTitle: "Побутова хімія · Домашні запаси",
      emptyMessage: "Тут ще немає позицій. Додайте те, що тримаєте вдома: порошок, мило, губки.",
      category: "laundry",
    },
    {
      section: "pharmacy",
      title: "Аптечка",
      documentTitle: "Аптечка · Домашні запаси",
      emptyMessage: "В аптечці ще немає позицій. Додайте першу.",
      category: "pain",
    },
  ])(
    "$section: тексти, типова категорія й запис — свої",
    async ({ section, title, documentTitle, emptyMessage, category }): Promise<void> => {
      test.notify({});
      const vm = test.createViewModel(section);
      expect(vm.getSnapshot()).toMatchObject({
        redirect: null,
        hasSection: true,
        content: "empty",
        texts: { title, documentTitle, emptyMessage, namePlaceholder: "Нова позиція" },
        addDefaults: { category, quantity: "1", priority: "necessary", status: "ok" },
      });

      await vm.add({ ...vm.getSnapshot().addDefaults, name: "Нове" });
      expect(test.add.mock.calls[0]?.[1]).toMatchObject({ module: section, category });
    },
  );

  it("кожен розділ показує лише свої позиції", (): void => {
    test.notify({ i1: itemDocument, i2: bread, i3: pills, b1: belongingDocument });

    expect(names("chemicals")).toEqual(["Порошок"]);
    expect(names("groceries")).toEqual(["Хліб"]);
    expect(names("pharmacy")).toEqual(["Пігулки"]);
    expect(view("groceries").rows[0]).toMatchObject({
      categoryLabel: "Хліб",
      categoryTone: "blue",
    });
  });

  it("невідома категорія — «Інше» в таблиці, сортуванні й картці; збереження її не чіпає", (): void => {
    test.notify({
      i1: { ...itemDocument, name: "Аміак", category: "garage" },
      i2: { ...itemDocument, name: "Мило", category: "bathroom" },
    });
    test.vm.sortBy(Column.Category);
    expect(test.vm.getSnapshot().rows).toMatchObject([
      { id: "i2" },
      { id: "i1", categoryLabel: "Інше", categoryTone: "neutral" },
    ]);

    test.vm.openItem("i1");
    expect(test.vm.getSnapshot().editor?.category).toBe("other");
    test.vm.saveItem({
      name: "Аміак 10%",
      category: "other",
      status: "ok",
      priority: "necessary",
      quantity: "",
    });
    expect(test.updateItem).toHaveBeenCalledExactlyOnceWith(
      "h1",
      "i1",
      { name: "Аміак 10%" },
      "u1",
    );
  });

  describe("категорію сховали в каталозі", (): void => {
    const input: ItemEditorInput = {
      name: "Гель",
      category: "kitchen",
      status: "low",
      priority: "necessary",
      quantity: "2",
    };

    // «kitchen» — форма ще тримає сховану категорію, «other» — вибрано ту, що показана замість неї.
    it.each(["kitchen", "other"])(
      "поки картка відкрита, у формі «%s»: решта полів записується, категорія — ні",
      (category): void => {
        test.notify({ i1: { ...itemDocument, category: "kitchen" } });
        test.vm.openItem("i1");
        test.setSections(withoutKitchen);

        expect(test.vm.saveItem({ ...input, category })).toBeNull();

        expect(test.updateItem).toHaveBeenCalledExactlyOnceWith(
          "h1",
          "i1",
          { name: "Гель", status: "low", quantity: 2 },
          "u1",
        );
        expect(test.vm.getSnapshot().editor).toBeNull();
      },
    );

    it("вибрана замість неї видима категорія записується", (): void => {
      test.notify({ i1: { ...itemDocument, category: "kitchen" } });
      test.vm.openItem("i1");
      test.setSections(withoutKitchen);

      test.vm.saveItem({ ...input, category: "bathroom" });

      expect(test.updateItem.mock.calls[0]?.[2]).toMatchObject({ category: "bathroom" });
    });

    it.each(["kitchen", "bread"])(
      "нову позицію з категорією «%s», якої форма не пропонує, не додає",
      async (category): Promise<void> => {
        test.setSections(withoutKitchen);

        await expect(test.vm.add({ ...input, category })).resolves.toBe(
          uk.stocks.addFailed("Гель"),
        );
        expect(test.add).not.toHaveBeenCalled();
      },
    );
  });

  describe("сортування", (): void => {
    it("у кожного розділу своє й у своєму ключі", (): void => {
      test.createViewModel("groceries").sortBy(Column.Name);

      expect(view("groceries").settings.sortBy).toBe(Column.Name);
      expect(view("chemicals").settings.sortBy).toBe(Column.Status);
      expect(view("pharmacy").settings.sortBy).toBe(Column.Status);
      expect(localStorage.getItem("groceries.listSettings")).toBe(
        '{"state":{"sortBy":"name","sortDirection":"ascending"},"version":0}',
      );
      expect(localStorage.getItem("chemicals.listSettings")).toBeNull();
    });

    it("збережене до одного модуля запасів діє: сортування розділів і спільні стовпці", (): void => {
      const stored = {
        "chemicals.listSettings":
          '{"state":{"sortBy":"category","sortDirection":"descending"},"version":0}',
        "pharmacy.listSettings":
          '{"state":{"sortBy":"priority","sortDirection":"ascending"},"version":0}',
        "groceries.listSettings":
          '{"state":{"sortBy":"name","sortDirection":"descending"},"version":0}',
        "inventory.columnSettings":
          '{"state":{"showPriority":true,"showCategory":true,"showQuantity":true},"version":0}',
      };
      for (const [key, value] of Object.entries(stored)) {
        localStorage.setItem(key, value);
      }
      test = createTestStocksSection();

      const columns = { showPriority: true, showCategory: true, showQuantity: true };
      expect(view("chemicals").settings).toEqual({
        ...columns,
        sortBy: Column.Category,
        sortDirection: SortDirection.Descending,
      });
      expect(view("pharmacy").settings).toEqual({
        ...columns,
        sortBy: Column.Priority,
        sortDirection: SortDirection.Ascending,
      });
      expect(view("groceries").settings).toEqual({
        ...columns,
        sortBy: Column.Name,
        sortDirection: SortDirection.Descending,
      });
      // Саме читання записів не змінює.
      expect(Object.fromEntries(Object.entries(localStorage))).toEqual(stored);
    });
  });

  describe("завантаження: у кеші є позиції лише іншого розділу", (): void => {
    beforeEach((): void => {
      test.notify({ i2: bread }, true);
    });

    it("свої позиції видно одразу, а порожній розділ чекає сервера", (): void => {
      expect(view("groceries")).toMatchObject({ content: "table", loadError: null });
      expect(view("chemicals").content).toBe("loading");

      test.notify({ i2: bread });
      expect(view("chemicals").content).toBe("empty");
    });

    it("сервер мовчить — помилка лише в порожньому розділі", (): void => {
      vi.advanceTimersByTime(SERVER_ANSWER_TIMEOUT_MS);

      expect(view("groceries")).toMatchObject({ content: "table", loadError: null });
      expect(view("chemicals")).toMatchObject({
        content: null,
        loadError: uk.stocks.loadFailed,
      });
    });

    it("без мережі порожній розділ пояснює, а не каже «порожньо»", (): void => {
      test.connectivity.setState({ online: false });

      expect(view("groceries").content).toBe("table");
      expect(view("chemicals")).toMatchObject({ content: "offline", loadError: null });
    });

    it("сервер двічі відмовив у підписці — помилка й над таблицею з кешу", async (): Promise<void> => {
      test.fail();
      await vi.advanceTimersByTimeAsync(0);
      test.fail();

      expect(view("groceries")).toMatchObject({
        content: "table",
        loadError: uk.stocks.loadFailed,
      });
    });
  });

  it("у кеші лише речі без мережі — пояснення, а не «порожньо»", (): void => {
    test.connectivity.setState({ online: false });
    test.notify({ b1: belongingDocument }, true);

    expect(view("chemicals").content).toBe("offline");
  });

  it("відмови сервера видно лише у своєму розділі", async (): Promise<void> => {
    test.notify({ i1: itemDocument, i2: bread });
    const rejection = { code: "permission-denied" };
    test.add.mockRejectedValueOnce(rejection);
    test.setStatus.mockRejectedValueOnce(rejection);
    test.updateItem.mockRejectedValueOnce(rejection);
    await test.vm.add({ ...test.vm.getSnapshot().addDefaults, name: "Мило" });
    test.vm.toggleStatus("i1");
    test.vm.togglePriority("i1");
    await vi.advanceTimersByTimeAsync(0);

    expect(view("chemicals")).toMatchObject({
      addError: uk.stocks.addFailed("Мило"),
      statusError: uk.stocks.statusFailed("Порошок"),
      editError: uk.itemEditor.failed,
    });
    expect(view("groceries")).toMatchObject({ addError: null, statusError: null, editError: null });

    // Запис у продуктах повідомлень хімії не прибирає.
    const groceries = test.createViewModel("groceries");
    await groceries.add({ ...groceries.getSnapshot().addDefaults, name: "Сир" });
    groceries.togglePriority("i2");
    expect(view("chemicals")).toMatchObject({
      addError: uk.stocks.addFailed("Мило"),
      editError: uk.itemEditor.failed,
    });
  });

  describe("розділ з каталогу", (): void => {
    const own: CatalogSection = {
      id: OWN_SECTION_ID,
      page: "stocks",
      name: "Гараж",
      icon: "car",
      order: 0,
      hidden: false,
      categories: [
        {
          id: "Tools000000000000000",
          sectionId: OWN_SECTION_ID,
          name: "Інструменти",
          tone: "brown",
          order: 0,
          hidden: false,
        },
      ],
    };

    it.each(["", "unknown"])("адреса з розділом «%s» веде на перший розділ", (section): void => {
      expect(view(section).redirect).toBe("/stocks/groceries");
    });

    it("прихований — на перший видимий", (): void => {
      patchSection("groceries", { hidden: true });

      expect(view("groceries").redirect).toBe("/stocks/chemicals");
      expect(view("").redirect).toBe("/stocks/chemicals");
      expect(view("chemicals").redirect).toBeNull();
    });

    it("каталог завантажується: вбудований не чекає, невідомий — лоадер без «+» і переходу", (): void => {
      test.catalog.setState({ loading: true });
      test.notify({});
      expect(view("chemicals")).toMatchObject({ redirect: null, content: "empty" });

      const unknown = test.createViewModel(OWN_SECTION_ID);
      expect(unknown.getSnapshot()).toMatchObject({
        redirect: null,
        content: "loading",
        hasSection: false,
        canSort: false,
        search: null,
        texts: { title: uk.menu.stocks },
      });

      test.catalog.setState({ loading: false, loadFailed: true });
      expect(unknown.getSnapshot().redirect).toBe("/stocks/groceries");
    });

    it("id з адреси, що збігається з полем об'єкта, — лише невідомий розділ, без відмов", (): void => {
      test.catalog.setState({ loading: true });

      expect(view("constructor")).toMatchObject({
        content: "loading",
        addError: null,
        statusError: null,
        editError: null,
      });
    });

    it("власний розділ: назва, нейтральні тексти, категорії, позиції й запис", async (): Promise<void> => {
      test.setSections((sections): readonly CatalogSection[] => [own, ...sections]);
      expect(view("").redirect).toBe(`/stocks/${OWN_SECTION_ID}`);

      test.notify({ i1: itemDocument });
      const vm = test.createViewModel(OWN_SECTION_ID);
      expect(vm.getSnapshot()).toMatchObject({
        redirect: null,
        content: "empty",
        texts: {
          title: "Гараж",
          documentTitle: "Гараж · Домашні запаси",
          emptyMessage: uk.stocks.emptyMessage("Гараж"),
          namePlaceholder: "Нова позиція",
        },
        addDefaults: { category: "Tools000000000000000" },
      });

      await vm.add({ ...vm.getSnapshot().addDefaults, name: "Свердло" });
      const added = { module: OWN_SECTION_ID, category: "Tools000000000000000" };
      expect(test.add.mock.calls[0]?.[1]).toMatchObject(added);

      test.notify({ i1: itemDocument, i2: { ...itemDocument, ...added, name: "Свердло" } });
      expect(vm.getSnapshot().rows).toMatchObject([
        { id: "i2", categoryLabel: "Інструменти", categoryTone: "brown" },
      ]);
      expect(names("chemicals")).toEqual(["Порошок"]);
    });

    it("перейменований вбудований: тексти з новою назвою, а після повернення типової — свої", (): void => {
      test.notify({});
      patchSection("chemicals", { name: "Побут" });
      expect(test.vm.getSnapshot().texts).toMatchObject({
        title: "Побут",
        documentTitle: "Побут · Домашні запаси",
        emptyMessage: uk.stocks.emptyMessage("Побут"),
      });

      patchSection("chemicals", { name: uk.nav.chemicals });
      expect(test.vm.getSnapshot().texts).toMatchObject(uk.stocks.sections.chemicals);
    });

    it("усі розділи приховано — пояснення без переходу, «+» і запису", async (): Promise<void> => {
      test.setSections((sections): readonly CatalogSection[] =>
        sections.map((section): CatalogSection => ({ ...section, hidden: true })),
      );

      expect(test.vm.getSnapshot()).toMatchObject({
        redirect: null,
        content: "noSections",
        hasSection: false,
        loadError: null,
        texts: { title: uk.menu.stocks, emptyMessage: uk.stocks.noSections },
      });
      await test.vm.add({ ...test.vm.getSnapshot().addDefaults, name: "Мило" });
      expect(test.add).not.toHaveBeenCalled();
    });
  });
});
