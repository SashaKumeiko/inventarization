import { Package, Pill } from "lucide-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import {
  categoryChangesDocument,
  CUSTOM_SECTION_ID,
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
  const openEdit = (id: string): void => {
    vm.openMenu(id);
    vm.openEdit();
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
      vm.openCreate();
      await test.failTwice("sections");

      expect(view()).toMatchObject({ content: "tree", canEdit: false, loadError: t.loadFailed });
      expect(vm.save({ name: "Дача", icon: "sprout" })).toBe(t.refused);
      expect(view().dialog?.kind).toBe("create");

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

  describe("форма", (): void => {
    beforeEach((): void => {
      test.load({ [CUSTOM_SECTION_ID]: customSectionDocument() });
    });

    it("новий розділ — на поточній сторінці, назва без пробілів по краях; панель закривається", (): void => {
      vm.openCreate();
      expect(view().dialog).toMatchObject({ kind: "create", name: "", icon: "package" });

      expect(vm.save({ name: "  Сад ", icon: "tree-pine" })).toBeNull();

      expect(test.api.createSection).toHaveBeenCalledWith(
        "h1",
        expect.objectContaining({ page: "stocks", name: "Сад", icon: "tree-pine" }),
      );
      expect(view().dialog).toBeNull();
    });

    it("порожня й задовга назва не зберігається; 24 символи — ще можна", (): void => {
      vm.openCreate();

      expect(vm.save({ name: "   ", icon: "package" })).toBe(t.nameRequired);
      expect(vm.save({ name: "а".repeat(25), icon: "package" })).toBe(t.nameTooLong);
      expect(test.api.createSection).not.toHaveBeenCalled();
      expect(view().dialog?.kind).toBe("create");

      expect(vm.save({ name: "а".repeat(24), icon: "package" })).toBeNull();
    });

    it("редагування пише лише змінене відносно відкритого розділу (ADR-009)", (): void => {
      openEdit("pharmacy");
      expect(view().dialog).toMatchObject({ kind: "edit", name: "Аптечка", icon: "heart-pulse" });
      // Інша людина тим часом змінила іконку: перейменування її не затирає.
      test.notify("sections", { pharmacy: sectionChangesDocument({ icon: "pill" }) });
      expect(row("pharmacy")?.icon).toBe(Pill);

      expect(vm.save({ name: "Ліки", icon: "heart-pulse" })).toBeNull();

      expect(test.api.mergeSection.mock.calls).toEqual([
        ["h1", "pharmacy", { name: "Ліки" }, "u1"],
      ]);
      expect(view().dialog).toBeNull();
    });

    it("без відкритої форми й за відкритого меню save нічого не записує", (): void => {
      const input = { name: "Сад", icon: "tree-pine" };

      expect(vm.save(input)).toBe(t.refused);
      vm.openMenu("pharmacy");
      expect(vm.save(input)).toBe(t.refused);

      expect(test.api.createSection).not.toHaveBeenCalled();
      expect(test.api.mergeSection).not.toHaveBeenCalled();
    });

    it("збереження без змін нічого не пише", (): void => {
      openEdit(CUSTOM_SECTION_ID);

      expect(vm.save({ name: "Дача ", icon: "sprout" })).toBeNull();
      expect(test.api.updateSection).not.toHaveBeenCalled();
    });

    it("невідома іконка показана коробкою, а зміна назви її не затирає", (): void => {
      test.notify("sections", {
        [CUSTOM_SECTION_ID]: customSectionDocument({ icon: "rocket" }),
      });
      expect(row(CUSTOM_SECTION_ID)?.icon).toBe(Package);
      openEdit(CUSTOM_SECTION_ID);

      vm.save({ name: "Космос", icon: "rocket" });

      expect(test.api.updateSection).toHaveBeenCalledWith(
        "h1",
        CUSTOM_SECTION_ID,
        { name: "Космос" },
        "u1",
      );
    });

    it("розділ видалила інша людина — його панель закривається", (): void => {
      vm.openMenu(CUSTOM_SECTION_ID);
      expect(view().dialog).toEqual({ kind: "menu", title: "Дача" });

      test.notify("sections", {});
      expect(view().dialog).toBeNull();
    });

    it("відмова сервера — повідомлення", async (): Promise<void> => {
      test.api.mergeSection.mockRejectedValueOnce({ code: "permission-denied" });
      openEdit("pharmacy");
      vm.save({ name: "Ліки", icon: "heart-pulse" });

      await vi.waitFor((): void => {
        expect(view().writeError).toBe(t.writeFailed);
      });
    });
  });
});
