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
    test.store.start({ householdId: "h1", uid: "u1" });
  });

  afterEach((): void => {
    vi.restoreAllMocks();
  });

  describe("завантаження", (): void => {
    it("до відповіді — типові значення; завантажено після обох підписок, зокрема з порожнього кешу", (): void => {
      expect(test.api.subscribeSections.mock.calls[0]?.[0]).toBe("h1");
      expect(test.api.subscribeCategories.mock.calls[0]?.[0]).toBe("h1");
      expect(state()).toEqual(initial);

      test.notify("sections", {}, true);
      expect(state().loading).toBe(true);

      test.notify("categories", {}, true);
      expect(state()).toEqual({ ...initial, loading: false });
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
        await test.failTwice(failed);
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

      expect(test.unsubscribe).toHaveBeenCalledTimes(3);
      expect(test.api.subscribeCategories).toHaveBeenCalledTimes(1);
      expect(state()).toEqual(initial);
    });

    it("retry після помилки підписується заново від імені того самого учасника", async (): Promise<void> => {
      await test.failTwice("sections");
      expect(state().loadFailed).toBe(true);

      test.store.retry();
      expect(state()).toEqual(initial);
      test.notify("sections", { [CUSTOM_SECTION_ID]: customSectionDocument() });
      test.notify("categories", {});

      expect(state()).toMatchObject({ loading: false, loadFailed: false });
      test.store.updateSection(CUSTOM_SECTION_ID, { name: "Город" });
      expect(test.api.updateSection).toHaveBeenCalledWith(
        "h1",
        CUSTOM_SECTION_ID,
        { name: "Город" },
        "u1",
      );
    });

    it("після reset retry нічого не запускає", (): void => {
      test.store.reset();
      test.store.retry();

      expect(test.api.subscribeSections).toHaveBeenCalledTimes(1);
    });

    it("новий запуск не бачить змін попереднього домогосподарства", (): void => {
      test.notify("sections", { [CUSTOM_SECTION_ID]: customSectionDocument() });
      test.store.start({ householdId: "h2", uid: "u1" });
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

  describe("позиції", (): void => {
    const item = { name: "Рис", module: "groceries", category: "grains" };

    it("запаси й речі — за розділом і категорією; пошкоджені пропущено; завантаження на них не чекає", (): void => {
      test.load();
      expect(state()).toMatchObject({ loading: false, items: null });

      test.notify("items", {
        i1: { ...item, status: "ok" },
        i2: { ...item, module: "clothes", category: "shoes" },
        i3: { ...item, module: 1 },
      });

      expect(state().items).toEqual([
        { id: "i1", sectionId: "groceries", categoryId: "grains" },
        { id: "i2", sectionId: "clothes", categoryId: "shoes" },
      ]);
    });

    it("порожній кеш — ще не «позицій немає», а після відповіді сервера порожній знімок діє", (): void => {
      test.notify("items", {}, true);
      expect(state().items).toBeNull();

      test.notify("items", {});
      expect(state().items).toEqual([]);
    });

    it("остаточна відмова позицій прибирає лише їх кількість: каталог завантажено й можна змінювати", async (): Promise<void> => {
      test.load();
      test.notify("items", { i1: item });
      await test.failTwice("items");

      expect(state()).toMatchObject({ loading: false, loadFailed: false, items: null });
      expect(test.store.createSection("stocks", { name: "Дача", icon: "sprout" })).toBe(true);
      expect(test.api.createSection).toHaveBeenCalledTimes(1);
    });

    it("відмова позицій не завершує завантаження каталогу", async (): Promise<void> => {
      await test.failTwice("items");

      expect(state()).toMatchObject({ loading: true, loadFailed: false });
    });
  });

  describe("запис розділу", (): void => {
    const input = { name: "Дача", icon: "sprout" };

    it("новий розділ — останній на своїй сторінці, зокрема після прихованого", (): void => {
      test.load({ [CUSTOM_SECTION_ID]: customSectionDocument({ order: 7.5, hidden: true }) });

      expect(test.store.createSection("stocks", input)).toBe(true);
      expect(test.store.createSection("belongings", input)).toBe(true);

      expect(test.api.createSection.mock.calls).toEqual([
        ["h1", { page: "stocks", ...input, order: 8.5, updatedBy: "u1" }],
        ["h1", { page: "belongings", ...input, order: 6, updatedBy: "u1" }],
      ]);
    });

    it("вбудований — setDoc з merge, власний — лише updateDoc; без змін — нічого", (): void => {
      test.load({ [CUSTOM_SECTION_ID]: customSectionDocument() });

      expect(test.store.updateSection("pharmacy", { name: "Ліки" })).toBe(true);
      expect(test.store.updateSection(CUSTOM_SECTION_ID, { icon: "tent" })).toBe(true);
      expect(test.store.updateSection("groceries", {})).toBe(true);

      expect(test.api.mergeSection.mock.calls).toEqual([
        ["h1", "pharmacy", { name: "Ліки" }, "u1"],
      ]);
      expect(test.api.updateSection.mock.calls).toEqual([
        ["h1", CUSTOM_SECTION_ID, { icon: "tent" }, "u1"],
      ]);
    });

    it("поки каталог завантажується або не завантажився, запису немає", async (): Promise<void> => {
      expect(test.store.createSection("stocks", input)).toBe(false);

      test.load();
      await test.failTwice("categories");
      expect(test.store.createSection("stocks", input)).toBe(false);
      expect(test.store.updateSection("pharmacy", { name: "Ліки" })).toBe(false);

      expect(test.api.createSection).not.toHaveBeenCalled();
      expect(test.api.mergeSection).not.toHaveBeenCalled();
    });

    it("відмова сервера — writeFailed до наступної спроби", async (): Promise<void> => {
      test.load();
      test.api.createSection.mockRejectedValueOnce({ code: "permission-denied" });
      test.store.createSection("stocks", input);
      await vi.waitFor((): void => {
        expect(state().writeFailed).toBe(true);
      });

      test.store.createSection("stocks", input);
      expect(state().writeFailed).toBe(false);
    });

    it("відмова після виходу стану не змінює", async (): Promise<void> => {
      test.load();
      test.api.mergeSection.mockRejectedValueOnce({ code: "permission-denied" });
      test.store.updateSection("pharmacy", { name: "Ліки" });
      test.store.reset();
      await vi.waitFor((): void => {
        expect(console.error).toHaveBeenCalled();
      });

      expect(state()).toEqual(initial);
    });
  });
});
