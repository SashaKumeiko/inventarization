import { describe, expect, it } from "vitest";
import { CatalogMapper } from "../CatalogMapper.ts";
import {
  categoryChangesDocument,
  CUSTOM_CATEGORY_ID,
  CUSTOM_SECTION_ID,
  customCategoryDocument,
  customSectionDocument,
  sectionChangesDocument,
} from "./documents.ts";

const mapper = new CatalogMapper();

describe("CatalogMapper: розділи", (): void => {
  const chemicals = {
    id: "chemicals",
    page: "stocks",
    name: "Хімія",
    icon: "spray-can",
    order: 1,
    hidden: false,
  };

  it.each([{ name: "Побут" }, { icon: "house" }, { order: -0.5 }, { hidden: true }])(
    "зміна одного поля вбудованого розділу не скидає решти: %j",
    (change): void => {
      expect(mapper.toSection("chemicals", sectionChangesDocument(change))).toEqual({
        ...chemicals,
        ...change,
      });
    },
  );

  it("власний розділ — з документа; без порядку — після вбудованих, без hidden — видимий", (): void => {
    expect(mapper.toSection(CUSTOM_SECTION_ID, customSectionDocument())).toEqual({
      id: CUSTOM_SECTION_ID,
      page: "stocks",
      name: "Дача",
      icon: "sprout",
      order: 1.5,
      hidden: false,
    });
    const { order: _, hidden: __, ...required } = customSectionDocument();
    expect(mapper.toSection(CUSTOM_SECTION_ID, required)).toMatchObject({
      order: 3,
      hidden: false,
    });
  });

  it.each(["page", "name", "icon"])("власний розділ без %s — пошкоджений", (field): void => {
    const { [field]: _, ...rest } = customSectionDocument();
    expect(mapper.toSection(CUSTOM_SECTION_ID, rest)).toBeNull();
  });

  it("документ, що не відповідає схемі, — пошкоджений", (): void => {
    expect(mapper.toSection("chemicals", sectionChangesDocument({ name: 1 }))).toBeNull();
    expect(mapper.toSection("chemicals", null)).toBeNull();
  });
});

describe("CatalogMapper: категорії", (): void => {
  it.each([{ name: "Прання" }, { tone: "plum" }, { order: 4.5 }, { hidden: true }])(
    "зміна одного поля вбудованої категорії не скидає решти: %j",
    (change): void => {
      expect(
        mapper.toCategory("chemicals_laundry", categoryChangesDocument("chemicals", change)),
      ).toEqual({
        id: "laundry",
        sectionId: "chemicals",
        name: "Пральня",
        tone: "blue",
        order: 0,
        hidden: false,
        ...change,
      });
    },
  );

  it("власна категорія — з документа; без кольору й порядку — перший колір і місце «Інше»", (): void => {
    const id = `chemicals_${CUSTOM_CATEGORY_ID}`;
    expect(mapper.toCategory(id, customCategoryDocument("chemicals"))).toEqual({
      id: CUSTOM_CATEGORY_ID,
      sectionId: "chemicals",
      name: "Насіння",
      tone: "brown",
      order: -1,
      hidden: false,
    });
    expect(
      mapper.toCategory(id, categoryChangesDocument("chemicals", { name: "Насіння" })),
    ).toMatchObject({ tone: "blue", order: 6, hidden: false });
  });

  it.each([
    { id: "laundry", tone: "blue" },
    { id: "kitchen", tone: "violet" },
    { id: CUSTOM_CATEGORY_ID, tone: "blue" },
  ])("невідомий колір категорії $id — запасний, решта змін діє", ({ id, tone }): void => {
    const changes = { name: "Прання", order: 4.5, hidden: true };
    expect(
      mapper.toCategory(
        `chemicals_${id}`,
        categoryChangesDocument("chemicals", { ...changes, tone: "red" }),
      ),
    ).toEqual({ id, sectionId: "chemicals", ...changes, tone });
  });

  it("власна категорія без назви — пошкоджена, зокрема вбудована іншого розділу", (): void => {
    const { name: _, ...rest } = customCategoryDocument("chemicals");
    expect(mapper.toCategory(`chemicals_${CUSTOM_CATEGORY_ID}`, rest)).toBeNull();
    expect(
      mapper.toCategory("chemicals_dairy", categoryChangesDocument("chemicals", { order: 1 })),
    ).toBeNull();
  });

  it("«Інше» власного розділу можна перейменувати, але не сховати", (): void => {
    expect(
      mapper.toCategory(
        `${CUSTOM_SECTION_ID}_other`,
        categoryChangesDocument(CUSTOM_SECTION_ID, { name: "Решта", hidden: true }),
      ),
    ).toEqual({
      id: "other",
      sectionId: CUSTOM_SECTION_ID,
      name: "Решта",
      tone: "neutral",
      order: 0,
      hidden: false,
    });
  });

  it.each(["pharmacy_laundry", "laundry", "chemicals_", "chemicals", "chemicals_laundry_x"])(
    "id документа %s не відповідає розділу chemicals — пошкоджений",
    (id): void => {
      expect(mapper.toCategory(id, customCategoryDocument("chemicals"))).toBeNull();
    },
  );

  it("документ, що не відповідає схемі, — пошкоджений", (): void => {
    expect(
      mapper.toCategory("chemicals_laundry", categoryChangesDocument("chemicals", { name: 1 })),
    ).toBeNull();
  });
});

describe("CatalogMapper: позиція", (): void => {
  const raw = { module: "Removed0000000000000", category: "other" };

  it("запас має статус, річ — ні", (): void => {
    expect(mapper.toItem("i1", { ...raw, name: "Рис", status: "ok" })).toEqual({
      id: "i1",
      name: "Рис",
      page: "stocks",
      sectionId: "Removed0000000000000",
      categoryId: "other",
    });
    expect(mapper.toItem("i1", { ...raw, name: "Куртка" })?.page).toBe("belongings");
  });

  it("позиція без назви не губиться, а без розділу — пошкоджена", (): void => {
    expect(mapper.toItem("i1", raw)?.name).toBe("Без назви");
    expect(mapper.toItem("i1", { category: "other" })).toBeNull();
  });
});
