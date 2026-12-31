import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CatalogSection } from "../../entities/section.ts";
import {
  categoryChangesDocument,
  CUSTOM_CATEGORY_ID,
  CUSTOM_SECTION_ID,
  customCategoryDocument,
  customSectionDocument,
  sectionChangesDocument,
} from "../../mappers/__tests__/documents.ts";
import type { CatalogPage } from "../../types/catalog.ts";
import type { CatalogState } from "../../types/catalogState.ts";
import { createTestCatalogStore } from "./fakeCatalogApi.ts";

const STOCKS = ["groceries", "chemicals", "pharmacy"];

describe("CatalogStore", (): void => {
  let test: ReturnType<typeof createTestCatalogStore>;
  let initial: CatalogState;

  const state = (): CatalogState => test.store.state.getState();
  const sectionIds = (page: CatalogPage): string[] =>
    state().sections[page].map(({ id }): string => id);
  const section = (id: string): CatalogSection | undefined =>
    [...state().sections.stocks, ...state().sections.belongings].find(
      (known): boolean => known.id === id,
    );
  const categoryIds = (id: string): string[] | undefined =>
    section(id)?.categories.map((category): string => category.id);

  beforeEach((): void => {
    vi.spyOn(console, "error").mockImplementation((): void => {});
    test = createTestCatalogStore();
    initial = state();
    test.store.start({ householdId: "h1" });
  });

  afterEach((): void => {
    vi.restoreAllMocks();
  });

  describe("завантаження", (): void => {
    it("до відповіді — типові значення; завантажено після обох підписок, зокрема з порожнього кешу", (): void => {
      expect(test.api.subscribeSections.mock.calls[0]?.[0]).toBe("h1");
      expect(test.api.subscribeCategories.mock.calls[0]?.[0]).toBe("h1");
      expect(state()).toEqual({ sections: initial.sections, loading: true, loadFailed: false });

      test.notify("sections", {}, true);
      expect(state().loading).toBe(true);

      test.notify("categories", {}, true);
      expect(state()).toEqual({ sections: initial.sections, loading: false, loadFailed: false });
    });

    it("зміни з кешу діють, не чекаючи сервера", (): void => {
      test.notify("sections", { chemicals: sectionChangesDocument({ name: "Побут" }) }, true);

      expect(section("chemicals")?.name).toBe("Побут");
    });

    it("після першої відмови підписується знову; друга — помилка, а решта каталогу діє", async (): Promise<void> => {
      test.notify("sections", { chemicals: sectionChangesDocument({ name: "Побут" }) });
      test.fail("categories");
      await vi.waitFor((): void => {
        expect(test.api.subscribeCategories).toHaveBeenCalledTimes(2);
      });
      expect(test.api.waitForPendingWrites).toHaveBeenCalledTimes(1);
      expect(test.api.subscribeSections).toHaveBeenCalledTimes(1);
      expect(state().loadFailed).toBe(false);

      test.fail("categories");
      expect(state()).toMatchObject({ loading: false, loadFailed: true });
      expect(section("chemicals")).toMatchObject({
        name: "Побут",
        categories: initial.sections.stocks[1]?.categories,
      });
    });

    it.each([
      ["sections", "categories"],
      ["categories", "sections"],
    ] as const)(
      "остаточна відмова %s не завершує завантаження, поки не відповіла %s",
      async (failed, pending): Promise<void> => {
        test.fail(failed);
        await vi.waitFor((): void => {
          expect(
            test.api.subscribeSections.mock.calls.length +
              test.api.subscribeCategories.mock.calls.length,
          ).toBe(3);
        });
        test.fail(failed);
        expect(state()).toMatchObject({ loading: true, loadFailed: true });

        test.notify(pending, {});
        expect(state()).toMatchObject({ loading: false, loadFailed: true });
      },
    );

    it("reset відписується, повертає типові значення й скасовує повторну підписку", async (): Promise<void> => {
      test.notify("sections", { [CUSTOM_SECTION_ID]: customSectionDocument() });
      test.fail("categories");
      expect(test.api.waitForPendingWrites).toHaveBeenCalledTimes(1);
      test.store.reset();
      // Таймер спрацьовує після всіх мікрозадач, скільки б їх не було в повторній підписці.
      await new Promise<void>((resolve): void => {
        setTimeout(resolve);
      });

      expect(test.unsubscribe).toHaveBeenCalledTimes(2);
      expect(test.api.subscribeCategories).toHaveBeenCalledTimes(1);
      expect(state()).toEqual(initial);
    });

    it("новий запуск не бачить змін попереднього домогосподарства", (): void => {
      test.notify("sections", { [CUSTOM_SECTION_ID]: customSectionDocument() });
      test.store.start({ householdId: "h2" });
      test.notify("categories", {});

      expect(state()).toEqual(initial);
    });
  });

  describe("розділи", (): void => {
    it("власний розділ стає на своє місце своєї сторінки й без документів має «Інше»", (): void => {
      test.notify("sections", { [CUSTOM_SECTION_ID]: customSectionDocument() });

      expect(sectionIds("stocks")).toEqual([
        "groceries",
        "chemicals",
        CUSTOM_SECTION_ID,
        "pharmacy",
      ]);
      expect(sectionIds("belongings")).toEqual(
        initial.sections.belongings.map(({ id }): string => id),
      );
      expect(section(CUSTOM_SECTION_ID)?.categories).toEqual([
        {
          id: "other",
          sectionId: CUSTOM_SECTION_ID,
          name: "Інше",
          tone: "neutral",
          order: 0,
          hidden: false,
        },
      ]);
    });

    it("прихований розділ лишається в переліку з ознакою hidden", (): void => {
      test.notify("sections", { pharmacy: sectionChangesDocument({ hidden: true }) });

      expect(sectionIds("stocks")).toEqual(STOCKS);
      expect(section("pharmacy")?.hidden).toBe(true);
    });

    it("переміщення вбудованого змінює порядок; без документа порядок знову типовий", (): void => {
      test.notify("sections", { pharmacy: sectionChangesDocument({ order: -1 }) });
      expect(sectionIds("stocks")).toEqual(["pharmacy", "groceries", "chemicals"]);

      test.notify("sections", {});
      expect(sectionIds("stocks")).toEqual(STOCKS);
    });

    it("однаковий порядок власних розділів — за id, незалежно від порядку документів", (): void => {
      const b = customSectionDocument({ order: 9 });
      test.notify("sections", { Bbb: b, Aaa: b });

      expect(sectionIds("stocks")).toEqual([...STOCKS, "Aaa", "Bbb"]);
    });

    it("пошкоджений документ не ламає решти: вбудований — типовий, власного немає", (): void => {
      test.notify("sections", {
        chemicals: sectionChangesDocument({ name: 1 }),
        [CUSTOM_SECTION_ID]: sectionChangesDocument({ name: "Дача" }),
        pharmacy: sectionChangesDocument({ name: "Ліки" }),
      });

      expect(sectionIds("stocks")).toEqual(STOCKS);
      expect(section("chemicals")?.name).toBe("Хімія");
      expect(section("pharmacy")?.name).toBe("Ліки");
    });
  });

  describe("категорії", (): void => {
    it("власна категорія — у своєму розділі; без порядку — перед «Інше»", (): void => {
      test.notify("categories", {
        [`electronics_${CUSTOM_CATEGORY_ID}`]: categoryChangesDocument("electronics", {
          name: "Дрони",
        }),
      });

      expect(categoryIds("electronics")).toEqual([
        "chargers",
        "gadgets",
        CUSTOM_CATEGORY_ID,
        "other",
      ]);
      expect(categoryIds("toys")).not.toContain(CUSTOM_CATEGORY_ID);
    });

    it("прихована вбудована лишається з ознакою hidden, перейменована — на своєму місці", (): void => {
      test.notify("categories", {
        electronics_chargers: categoryChangesDocument("electronics", { hidden: true }),
        electronics_gadgets: categoryChangesDocument("electronics", { name: "Пристрої" }),
      });

      expect(section("electronics")?.categories).toMatchObject([
        { id: "chargers", hidden: true },
        { id: "gadgets", name: "Пристрої", hidden: false },
        { id: "other", hidden: false },
      ]);
    });

    it("категорія розділу, якого немає, не ламає каталогу; розділ з'явився — вона в ньому", (): void => {
      test.notify("sections", {});
      test.notify("categories", {
        [`${CUSTOM_SECTION_ID}_${CUSTOM_CATEGORY_ID}`]: customCategoryDocument(CUSTOM_SECTION_ID),
      });
      expect(state().sections).toEqual(initial.sections);

      test.notify("sections", { [CUSTOM_SECTION_ID]: customSectionDocument() });
      expect(categoryIds(CUSTOM_SECTION_ID)).toEqual([CUSTOM_CATEGORY_ID, "other"]);
    });
  });
});
