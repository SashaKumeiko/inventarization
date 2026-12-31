import { Package, Pill } from "lucide-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import {
  categoryChangesDocument,
  CUSTOM_CATEGORY_ID,
  CUSTOM_SECTION_ID,
  customCategoryDocument,
  customSectionDocument,
  sectionChangesDocument,
} from "../../stores/__tests__/fakeCatalogApi.ts";
import type { SectionRowView, SectionsView } from "../../types/sectionsView.ts";
import { SectionsViewModel } from "../SectionsViewModel.ts";
import { createTestSections, testPagePath } from "./testSections.ts";

const t = uk.catalog;

const item = (category: string, module = "chemicals"): Record<string, unknown> => ({
  module,
  category,
});

describe("SectionsViewModel", (): void => {
  let test: ReturnType<typeof createTestSections>;
  let vm: SectionsViewModel;

  const view = (): SectionsView => vm.getSnapshot();
  const row = (id: string): SectionRowView | undefined =>
    view().sections.find((section): boolean => section.id === id);
  const confirmation = (): string | undefined => {
    const { dialog } = view();
    return dialog?.kind === "confirm" ? dialog.message : undefined;
  };

  /** Дії відкритого меню: активна — id, неактивна — `-id`. */
  const actions = (): string[] | undefined => {
    const { dialog } = view();
    return dialog?.kind === "menu"
      ? dialog.actions.map(({ id, enabled }): string => (enabled ? id : `-${id}`))
      : undefined;
  };

  const lostNames = (page: string): string[] | undefined =>
    new SectionsViewModel(test.store, testPagePath, page)
      .getSnapshot()
      .withoutSection?.items.map(({ name }): string => name);

  const openEdit = (id: string): void => {
    vm.dialog.openSectionMenu(id);
    vm.dialog.run("edit");
  };

  beforeEach((): void => {
    vi.spyOn(console, "error").mockImplementation((): void => {});
    test = createTestSections();
    vm = new SectionsViewModel(test.store, testPagePath, "stocks");
  });

  afterEach((): void => {
    vi.restoreAllMocks();
  });

  describe("дерево", (): void => {
    it("розділи сторінки з адреси; без неї чи з невідомою — «Запаси»", (): void => {
      test.load();
      expect(view().pages).toEqual([
        { page: "stocks", label: uk.menu.stocks, path: "/sections/stocks", current: true },
        {
          page: "belongings",
          label: uk.menu.belongings,
          path: "/sections/belongings",
          current: false,
        },
      ]);
      const names = (page: string | undefined): string[] =>
        new SectionsViewModel(test.store, testPagePath, page)
          .getSnapshot()
          .sections.map(({ name }): string => name);

      expect(names("stocks")).toEqual(["Продукти", "Хімія", "Аптечка"]);
      expect(names("belongings")).toHaveLength(6);
      expect(names(undefined)).toEqual(names("stocks"));
      expect(names("trip")).toEqual(names("stocks"));
    });

    it("позиції прихованої й невідомої категорії рахуються в «Інше», чужих розділів — ні", (): void => {
      test.load(
        {},
        {
          chemicals_laundry: categoryChangesDocument("chemicals", { hidden: true }),
          chemicals_kitchen: categoryChangesDocument("chemicals", { name: "Кухонне" }),
        },
        {
          i1: item("kitchen"),
          i2: item("kitchen"),
          i3: item("laundry"),
          i4: item("Removed0000000000000"),
          i5: item("other"),
          i6: item("other", "pharmacy"),
        },
      );

      const chemicals = row("chemicals");
      expect(chemicals?.categoryCount).toBe(t.categoryCount(6));
      expect(chemicals?.categories.map(({ id }): string => id)).not.toContain("laundry");
      expect(chemicals?.categories).toContainEqual({
        id: "kitchen",
        name: "Кухонне",
        tone: "violet",
        itemCount: t.itemCount(2),
        actionsLabel: t.categoryActions("Кухонне"),
      });
      expect(chemicals?.categories.at(-1)).toMatchObject({
        id: "other",
        itemCount: t.itemCount(3),
      });
    });

    it("поки позиції невідомі, кількості немає", (): void => {
      test.load();

      expect(view().content).toBe("tree");
      expect(row("chemicals")?.categories[0]?.itemCount).toBeNull();
    });
  });

  describe("завантаження", (): void => {
    it("до відповіді — лоадер без дій", (): void => {
      expect(view()).toMatchObject({ content: "loading", canEdit: false, loadError: null });

      test.load();
      expect(view()).toMatchObject({ content: "tree", canEdit: true });
    });

    it("помилка — текст і дерево без дій; відкрита форма не зберігає; повтор завантажує знову", async (): Promise<void> => {
      test.load();
      vm.dialog.openCreateSection();
      await test.failTwice("sections");

      expect(view()).toMatchObject({ content: "tree", canEdit: false, loadError: t.loadFailed });
      expect(vm.dialog.saveSection({ name: "Дача", icon: "sprout" })).toBe(t.refused);
      expect(view().dialog).toMatchObject({ kind: "section", isNew: true });

      vm.retry();
      test.load();
      expect(view()).toMatchObject({ canEdit: true, loadError: null });
    });

    it("підписка на позиції впала — кількостей немає, а редагувати можна", async (): Promise<void> => {
      test.load({}, {}, { i1: item("kitchen") });
      await test.failTwice("items");

      expect(view()).toMatchObject({ content: "tree", canEdit: true, loadError: null });
      expect(
        row("chemicals")?.categories.every(({ itemCount }): boolean => itemCount === null),
      ).toBe(true);
    });
  });

  describe("категорії", (): void => {
    const customId = `chemicals_${CUSTOM_CATEGORY_ID}`;

    beforeEach((): void => {
      test.load(
        {},
        { [customId]: customCategoryDocument("chemicals") },
        { i1: item("kitchen"), i2: item("kitchen"), i3: item(CUSTOM_CATEGORY_ID) },
      );
    });

    it("нова категорія: назва без пробілів по краях, до 30 символів", (): void => {
      vm.dialog.openCreateCategory("chemicals");
      expect(view().dialog).toMatchObject({ kind: "category", isNew: true, name: "" });

      expect(vm.dialog.saveCategory("  ")).toBe(t.categoryNameRequired);
      expect(vm.dialog.saveCategory("а".repeat(31))).toBe(t.categoryNameTooLong);
      expect(vm.dialog.saveCategory(` ${"а".repeat(30)} `)).toBeNull();

      expect(test.api.createCategory).toHaveBeenCalledExactlyOnceWith(
        "h1",
        expect.objectContaining({ sectionId: "chemicals", name: "а".repeat(30) }),
      );
      expect(view().dialog).toBeNull();
    });

    it("перейменування пише нову назву, а без змін — нічого", (): void => {
      vm.dialog.openCategoryMenu("chemicals", "kitchen");
      vm.dialog.run("edit");
      expect(view().dialog).toMatchObject({ kind: "category", isNew: false, name: "Кухня" });
      expect(vm.dialog.saveCategory("Кухня ")).toBeNull();
      expect(test.api.mergeCategory).not.toHaveBeenCalled();

      vm.dialog.openCategoryMenu("chemicals", "kitchen");
      vm.dialog.run("edit");
      expect(vm.dialog.saveCategory("Посуд")).toBeNull();
      expect(test.api.mergeCategory).toHaveBeenCalledTimes(1);
    });

    it("в «Інше» є лише «Перейменувати»", (): void => {
      vm.dialog.openCategoryMenu("chemicals", "other");

      expect(view().dialog).toMatchObject({
        kind: "menu",
        actions: [{ id: "edit", label: t.rename, enabled: true }],
      });
    });

    it("підтвердження називає поточну кількість позицій і назву «Інше»; без нього — нічого", (): void => {
      vm.dialog.openCategoryMenu("chemicals", "kitchen");
      vm.dialog.run("delete");
      expect(confirmation()).toBe(t.deleteCategoryQuestion("Кухня", 2, "Інше"));

      test.notify("items", { i1: item("kitchen"), i3: item("laundry") });
      test.notify("categories", {
        chemicals_other: categoryChangesDocument("chemicals", { name: "Решта" }),
      });
      expect(confirmation()).toBe(t.deleteCategoryQuestion("Кухня", 1, "Решта"));

      vm.dialog.close();
      expect(test.api.removeCategory).not.toHaveBeenCalled();
    });

    it("позиції схованої раніше категорії в кількість не входять і не змінюються", (): void => {
      test.notify("categories", {
        chemicals_laundry: categoryChangesDocument("chemicals", { hidden: true }),
      });
      test.notify("items", { i1: item("kitchen"), i2: item("laundry") });
      vm.dialog.openCategoryMenu("chemicals", "kitchen");
      vm.dialog.run("delete");

      expect(confirmation()).toBe(t.deleteCategoryQuestion("Кухня", 1, "Інше"));
      expect(vm.dialog.confirm()).toBeNull();
      expect(test.api.removeCategory.mock.calls[0]?.[1].itemIds).toEqual(["i1"]);
      expect(view().dialog).toBeNull();
    });

    it("позиції стали невідомі — і меню, і підтвердження це пояснюють", async (): Promise<void> => {
      vm.dialog.openCategoryMenu("chemicals", "kitchen");
      vm.dialog.run("delete");
      await test.failTwice("items");

      expect(view().dialog).toMatchObject({ message: t.itemsUnknown, canConfirm: false });
      expect(vm.dialog.confirm()).toBe(t.refused);

      vm.dialog.openCategoryMenu("chemicals", "kitchen");
      expect(view().dialog).toMatchObject({
        actions: [
          { id: "edit" },
          { id: "up" },
          { id: "down" },
          { id: "delete", enabled: false, hint: t.itemsUnknown },
        ],
      });
      expect(test.api.removeCategory).not.toHaveBeenCalled();
    });

    it("понад 499 позицій — видалити не можна, причину видно", (): void => {
      test.notify(
        "items",
        Object.fromEntries(
          Array.from({ length: 500 }, (_, index): [string, unknown] => [
            `i${index}`,
            item("kitchen"),
          ]),
        ),
      );
      vm.dialog.openCategoryMenu("chemicals", "kitchen");

      expect(view().dialog).toMatchObject({
        actions: [
          { id: "edit" },
          { id: "up" },
          { id: "down" },
          { id: "delete", enabled: false, hint: t.tooManyItems(499) },
        ],
      });
    });

    it("категорію прибрала інша людина — панель закривається й не з'являється знову", (): void => {
      vm.dialog.openCategoryMenu("chemicals", CUSTOM_CATEGORY_ID);
      test.notify("categories", {});
      expect(view().dialog).toBeNull();

      test.notify("categories", { [customId]: customCategoryDocument("chemicals") });
      expect(view().dialog).toBeNull();
    });
  });

  describe("порядок, приховування й видалення розділу", (): void => {
    const custom = { [CUSTOM_SECTION_ID]: customSectionDocument() };

    it("«Видалити» — лише у власного порожнього; поки сервер не підтвердив позицій — неактивна з поясненням", (): void => {
      test.load(custom);
      vm.dialog.openSectionMenu(CUSTOM_SECTION_ID);
      expect(actions()).toEqual(["edit", "up", "down", "hide", "-delete"]);
      expect(view().dialog).toMatchObject({
        actions: expect.arrayContaining([
          expect.objectContaining({ id: "delete", hint: t.itemsUnconfirmed }),
        ]),
      });
      test.notify("items", { i1: item("other", "pharmacy") }, true);
      expect(actions()).toEqual(["edit", "up", "down", "hide", "-delete"]);

      test.notify("items", {});
      expect(actions()).toEqual(["edit", "up", "down", "hide", "delete"]);
      test.notify("items", { i1: item("other", CUSTOM_SECTION_ID) });
      expect(actions()).toEqual(["edit", "up", "down", "hide"]);
      vm.dialog.openSectionMenu("groceries");
      expect(actions()).toEqual(["edit", "-up", "down", "hide"]);
    });

    it("«Вище» кілька разів: меню відкрите, стан дій — за поточним каталогом", (): void => {
      test.load();
      vm.dialog.openSectionMenu("pharmacy");
      expect(actions()).toEqual(["edit", "up", "-down", "hide"]);

      for (const expected of [0.5, -1]) {
        expect(vm.dialog.run("up")).toBe(false);
        const [change] = test.api.setSectionOrders.mock.lastCall?.[1] ?? [];
        expect(change).toMatchObject({ id: "pharmacy", order: expected });
        test.notify("sections", { pharmacy: sectionChangesDocument({ order: expected }) });
      }

      expect(actions()).toEqual(["edit", "-up", "down", "hide"]);
      expect(view().sections[0]?.id).toBe("pharmacy");
    });

    it("категорія рухається так само; остання перед «Інше» нижче не йде", (): void => {
      test.load({}, {}, {});
      vm.dialog.openCategoryMenu("chemicals", "babyLaundry");
      expect(actions()).toEqual(["edit", "up", "-down", "delete"]);

      vm.dialog.run("up");
      expect(test.api.setCategoryOrders).toHaveBeenCalledWith(
        "h1",
        "chemicals",
        [{ id: "babyLaundry", order: 3.5, builtIn: true }],
        "u1",
      );
      test.notify("categories", {
        chemicals_babyLaundry: categoryChangesDocument("chemicals", { order: 3.5 }),
      });
      expect(actions()).toEqual(["edit", "up", "down", "delete"]);
    });

    it("схований розділ — у «Приховані (N)», звідки повертається; останній видимий не ховається", (): void => {
      test.load();
      expect(view().hidden).toBeNull();
      vm.dialog.openSectionMenu("pharmacy");
      expect(vm.dialog.run("hide")).toBe(true);
      expect(view().dialog).toBeNull();

      const hidden = sectionChangesDocument({ hidden: true });
      test.notify("sections", { pharmacy: hidden, groceries: hidden });
      expect(view().hidden).toMatchObject({
        label: t.hiddenSections(2),
        sections: [{ id: "groceries" }, { id: "pharmacy", name: "Аптечка" }],
      });
      vm.dialog.openSectionMenu("chemicals");
      expect(view().dialog).toMatchObject({
        actions: expect.arrayContaining([
          expect.objectContaining({ id: "hide", enabled: false, hint: t.lastVisible }),
        ]),
      });
      expect(vm.dialog.run("hide")).toBe(false);

      vm.restoreSection("pharmacy");
      expect(test.api.mergeSection.mock.calls).toEqual([
        ["h1", "pharmacy", { hidden: true }, "u1"],
        ["h1", "pharmacy", { hidden: false }, "u1"],
      ]);
    });

    it("останній видимий розділ не видаляється, причину видно", (): void => {
      const hidden = sectionChangesDocument({ hidden: true });
      const others = { groceries: hidden, chemicals: hidden };
      test.load({ ...custom, ...others }, {}, {});
      vm.dialog.openSectionMenu(CUSTOM_SECTION_ID);
      vm.dialog.run("delete");
      expect(view().dialog).toMatchObject({ canConfirm: true });

      // Решту розділів сховала інша людина, поки підтвердження відкрите.
      test.notify("sections", { ...custom, ...others, pharmacy: hidden });
      expect(view().dialog).toMatchObject({ message: t.lastVisibleRemoval, canConfirm: false });
      expect(vm.dialog.confirm()).toBe(t.refused);

      vm.dialog.openSectionMenu(CUSTOM_SECTION_ID);
      expect(actions()).toEqual(["edit", "-up", "-down", "-hide", "-delete"]);
      expect(view().dialog).toMatchObject({
        actions: expect.arrayContaining([
          expect.objectContaining({ id: "delete", hint: t.lastVisibleRemoval }),
        ]),
      });
      expect(test.api.deleteSection).not.toHaveBeenCalled();
    });

    it("зв'язок зник під час підтвердження — видалити не можна, доки не відповість сервер", (): void => {
      test.load(custom, {}, {});
      vm.dialog.openSectionMenu(CUSTOM_SECTION_ID);
      vm.dialog.run("delete");
      test.notify("items", {}, true);
      expect(view().dialog).toMatchObject({ message: t.itemsUnconfirmed, canConfirm: false });

      test.notify("items", {});
      expect(vm.dialog.confirm()).toBeNull();
    });

    it("позиція з'явилася під час підтвердження — видалити вже не можна", (): void => {
      test.load(custom, {}, {});
      vm.dialog.openSectionMenu(CUSTOM_SECTION_ID);
      vm.dialog.run("delete");
      expect(view().dialog).toMatchObject({
        message: t.deleteSectionQuestion("Дача"),
        canConfirm: true,
      });

      test.notify("items", { i1: item("other", CUSTOM_SECTION_ID) });
      expect(view().dialog).toMatchObject({ message: t.sectionNotEmpty, canConfirm: false });
      expect(vm.dialog.confirm()).toBe(t.refused);
      expect(test.api.deleteSection).not.toHaveBeenCalled();

      test.notify("items", {});
      expect(vm.dialog.confirm()).toBeNull();
      expect(test.api.deleteSection).toHaveBeenCalledTimes(1);
    });
  });

  describe("«Без розділу»", (): void => {
    const items = {
      s1: { ...item("other", CUSTOM_SECTION_ID), name: "Сапа", status: "ok" },
      s2: { ...item("other", CUSTOM_SECTION_ID), name: "Лійка", status: "low" },
      b1: { ...item("other", CUSTOM_SECTION_ID), name: "Гамак" },
      p1: { ...item("pain", "pharmacy"), name: "Бинт", status: "ok" },
    };
    it("на сторінці за формою позиції; розділ з'явився — рядка немає", (): void => {
      test.load({}, {}, items);
      expect(view().withoutSection?.label).toBe(t.itemsWithoutSection(2));
      expect(lostNames("stocks")).toEqual(["Лійка", "Сапа"]);
      expect(lostNames("belongings")).toEqual(["Гамак"]);

      test.notify("sections", { [CUSTOM_SECTION_ID]: customSectionDocument() });
      expect(view().withoutSection).toBeNull();
    });

    it("поки каталог завантажується, не підтверджений сервером або впав, рядка немає", async (): Promise<void> => {
      test.notify("items", items);
      test.notify("sections", {}, true);
      expect(view().withoutSection).toBeNull();
      test.notify("categories", {}, true);
      expect(view().withoutSection).toBeNull();

      test.notify("sections", {});
      expect(view().withoutSection).not.toBeNull();
      await test.failTwice("sections");
      expect(view().withoutSection).toBeNull();
    });

    it("видалення — лише після підтвердження", (): void => {
      test.load({}, {}, items);
      vm.dialog.openDeleteItem("s1");
      expect(view().dialog).toMatchObject({ message: t.deleteItemQuestion("Сапа") });
      vm.dialog.close();
      expect(test.api.deleteItem).not.toHaveBeenCalled();

      vm.dialog.openDeleteItem("s1");
      expect(vm.dialog.confirm()).toBeNull();
      expect(test.api.deleteItem.mock.calls).toEqual([["h1", "s1"]]);
      expect(view().dialog).toBeNull();
    });
  });

  describe("форма", (): void => {
    beforeEach((): void => {
      test.load({ [CUSTOM_SECTION_ID]: customSectionDocument() });
    });

    it("новий розділ — на поточній сторінці, назва без пробілів по краях; панель закривається", (): void => {
      vm.dialog.openCreateSection();
      expect(view().dialog).toMatchObject({
        kind: "section",
        isNew: true,
        name: "",
        icon: "package",
      });

      expect(vm.dialog.saveSection({ name: "  Сад ", icon: "tree-pine" })).toBeNull();

      expect(test.api.createSection).toHaveBeenCalledWith(
        "h1",
        expect.objectContaining({ page: "stocks", name: "Сад", icon: "tree-pine" }),
      );
      expect(view().dialog).toBeNull();
    });

    it("порожня й задовга назва не зберігається; 24 символи — ще можна", (): void => {
      vm.dialog.openCreateSection();

      expect(vm.dialog.saveSection({ name: "   ", icon: "package" })).toBe(t.nameRequired);
      expect(vm.dialog.saveSection({ name: "а".repeat(25), icon: "package" })).toBe(t.nameTooLong);
      expect(test.api.createSection).not.toHaveBeenCalled();
      expect(view().dialog).toMatchObject({ kind: "section", isNew: true });

      expect(vm.dialog.saveSection({ name: "а".repeat(24), icon: "package" })).toBeNull();
    });

    it("редагування пише лише змінене відносно відкритого розділу (ADR-009)", (): void => {
      openEdit("pharmacy");
      expect(view().dialog).toMatchObject({
        kind: "section",
        isNew: false,
        name: "Аптечка",
        icon: "heart-pulse",
      });
      // Інша людина тим часом змінила іконку: перейменування її не затирає.
      test.notify("sections", { pharmacy: sectionChangesDocument({ icon: "pill" }) });
      expect(row("pharmacy")?.icon).toBe(Pill);

      expect(vm.dialog.saveSection({ name: "Ліки", icon: "heart-pulse" })).toBeNull();

      expect(test.api.mergeSection.mock.calls).toEqual([
        ["h1", "pharmacy", { name: "Ліки" }, "u1"],
      ]);
      expect(view().dialog).toBeNull();
    });

    it("без відкритої форми й за відкритого меню save нічого не записує", (): void => {
      const input = { name: "Сад", icon: "tree-pine" };

      expect(vm.dialog.saveSection(input)).toBe(t.refused);
      vm.dialog.openSectionMenu("pharmacy");
      expect(vm.dialog.saveSection(input)).toBe(t.refused);

      expect(test.api.createSection).not.toHaveBeenCalled();
      expect(test.api.mergeSection).not.toHaveBeenCalled();
    });

    it("збереження без змін нічого не пише", (): void => {
      openEdit(CUSTOM_SECTION_ID);

      expect(vm.dialog.saveSection({ name: "Дача ", icon: "sprout" })).toBeNull();
      expect(test.api.updateSection).not.toHaveBeenCalled();
    });

    it("невідома іконка показана коробкою, а зміна назви її не затирає", (): void => {
      test.notify("sections", {
        [CUSTOM_SECTION_ID]: customSectionDocument({ icon: "rocket" }),
      });
      expect(row(CUSTOM_SECTION_ID)?.icon).toBe(Package);
      openEdit(CUSTOM_SECTION_ID);

      vm.dialog.saveSection({ name: "Космос", icon: "rocket" });

      expect(test.api.updateSection).toHaveBeenCalledWith(
        "h1",
        CUSTOM_SECTION_ID,
        { name: "Космос" },
        "u1",
      );
    });

    it("розділ видалила інша людина — його панель закривається", (): void => {
      vm.dialog.openSectionMenu(CUSTOM_SECTION_ID);
      expect(view().dialog).toMatchObject({ kind: "menu", title: "Дача" });

      test.notify("sections", {});
      expect(view().dialog).toBeNull();
    });

    it("відмова сервера — повідомлення", async (): Promise<void> => {
      test.api.mergeSection.mockRejectedValueOnce({ code: "permission-denied" });
      openEdit("pharmacy");
      vm.dialog.saveSection({ name: "Ліки", icon: "heart-pulse" });

      await vi.waitFor((): void => {
        expect(view().writeError).toBe(t.writeFailed);
      });
    });
  });
});
