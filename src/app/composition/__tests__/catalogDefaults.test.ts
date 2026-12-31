import {
  Apple,
  Backpack,
  Bath,
  FileText,
  HeartPulse,
  type LucideIcon,
  Shirt,
  Smartphone,
  SprayCan,
  ToyBrick,
} from "lucide-react";
import { describe, expect, it } from "vitest";
import { BelongingsSectionViewModel } from "../../../modules/belongings/composition.ts";
import {
  type CatalogPage,
  type CatalogSection,
  DEFAULT_SECTION_IDS,
  sectionIcon,
} from "../../../modules/catalog/index.ts";
import { ChemicalsListViewModel } from "../../../modules/chemicals/composition.ts";
import { GroceriesListViewModel } from "../../../modules/groceries/composition.ts";
import { PharmacyListViewModel } from "../../../modules/pharmacy/composition.ts";
import { MODULE_IDS } from "../../../shared/consts/item.ts";
import { SHOPPING_PATH } from "../../paths.ts";
import { pageSections } from "../../registry/navigation.ts";
import type { NavEntry } from "../../registry/types.ts";
import { createAppContainer } from "../appContainer.ts";
import { createAppModules } from "../appModules.ts";
import { createFakeAppStores } from "./fakeAppStores.ts";

interface ExpectedSection {
  id: string;
  name: string;
  icon: LucideIcon;
  /** Id, підпис і колір плашки в порядку показу. */
  categories: readonly (readonly [id: string, name: string, tone: string])[];
}

/** Розділи й категорії, якими вони були до каталогу (CAT-02): без змін користувача такими й лишаються. */
const BEFORE_CATALOG: Record<CatalogPage, readonly ExpectedSection[]> = {
  stocks: [
    {
      id: "groceries",
      name: "Продукти",
      icon: Apple,
      categories: [
        ["produce", "Овочі та фрукти", "cyan"],
        ["meatFish", "М’ясо та риба", "pink"],
        ["dairy", "Молочне", "blue"],
        ["bread", "Хліб", "blue"],
        ["grains", "Крупи та макарони", "blue"],
        ["preserves", "Консервація", "violet"],
        ["drinks", "Напої", "cyan"],
        ["sweets", "Солодощі", "pink"],
        ["saucesSpices", "Соуси та спеції", "violet"],
        ["vegan", "Веган", "cyan"],
        ["babyFood", "Дитяча їжа", "blue"],
        ["babyDrinks", "Дитячі напої", "blue"],
        ["other", "Інше", "neutral"],
      ],
    },
    {
      id: "chemicals",
      name: "Хімія",
      icon: SprayCan,
      categories: [
        ["laundry", "Пральня", "blue"],
        ["kitchen", "Кухня", "violet"],
        ["bathroom", "Ванна", "cyan"],
        ["cleaning", "Прибирання", "pink"],
        ["childCare", "Дитяча гігієна", "blue"],
        ["babyLaundry", "Дитяче прання", "blue"],
        ["other", "Інше", "neutral"],
      ],
    },
    {
      id: "pharmacy",
      name: "Аптечка",
      icon: HeartPulse,
      categories: [
        ["pain", "Знеболювальні", "blue"],
        ["fever", "Від температури", "pink"],
        ["antiseptics", "Антисептики", "cyan"],
        ["dressings", "Перев’язувальні", "violet"],
        ["allergy", "Від алергії", "violet"],
        ["stomach", "Шлунок", "blue"],
        ["skin", "Для шкіри", "pink"],
        ["vitamins", "Вітаміни", "cyan"],
        ["child", "Для дитини", "blue"],
        ["other", "Інше", "neutral"],
      ],
    },
  ],
  belongings: [
    {
      id: "clothes",
      name: "Одяг і взуття",
      icon: Shirt,
      categories: [
        ["outerwear", "Верхній одяг", "blue"],
        ["everyday", "Повсякденний", "cyan"],
        ["underwear", "Білизна", "violet"],
        ["sport", "Спорт", "pink"],
        ["shoes", "Взуття", "blue"],
        ["other", "Інше", "neutral"],
      ],
    },
    {
      id: "hygiene",
      name: "Гігієна",
      icon: Bath,
      categories: [
        ["care", "Догляд", "cyan"],
        ["cosmetics", "Косметика", "pink"],
        ["appliances", "Прилади", "violet"],
        ["other", "Інше", "neutral"],
      ],
    },
    {
      id: "electronics",
      name: "Техніка",
      icon: Smartphone,
      categories: [
        ["chargers", "Зарядки й кабелі", "blue"],
        ["gadgets", "Гаджети", "violet"],
        ["other", "Інше", "neutral"],
      ],
    },
    {
      id: "documents",
      name: "Документи",
      icon: FileText,
      categories: [
        ["identity", "Посвідчення", "blue"],
        ["insurance", "Страховки", "cyan"],
        ["tickets", "Квитки й бронювання", "violet"],
        ["cards", "Картки", "pink"],
        ["other", "Інше", "neutral"],
      ],
    },
    {
      id: "toys",
      name: "Іграшки",
      icon: ToyBrick,
      categories: [
        ["plush", "М’які", "pink"],
        ["construction", "Конструктори", "blue"],
        ["boardGames", "Настільні ігри", "violet"],
        ["outdoor", "Для вулиці", "cyan"],
        ["other", "Інше", "neutral"],
      ],
    },
    {
      id: "otherBelongings",
      name: "Інше",
      icon: Backpack,
      categories: [
        ["bags", "Сумки й рюкзаки", "blue"],
        ["accessories", "Аксесуари", "pink"],
        ["leisure", "Для відпочинку", "cyan"],
        ["other", "Інше", "neutral"],
      ],
    },
  ],
};

interface CategoryOption {
  value: string;
  label: string;
}

const categoryOptions = ({ categories }: CatalogSection): CategoryOption[] =>
  categories.map(({ id, name }): CategoryOption => ({ value: id, label: name }));

/** З порожніми колекціями каталог дає те саме, що й раніше бачив користувач (REQ-CAT-07). */
describe("каталог без змін користувача", (): void => {
  const { stores } = createFakeAppStores();
  const modules = createAppModules(stores);
  const container = createAppContainer(
    stores,
    { navigate: async (): Promise<void> => {} },
    modules,
  );
  const sections = stores.catalog.state.getState().sections;
  const allSections = [...sections.stocks, ...sections.belongings];

  it.each(["stocks", "belongings"] as const)(
    "розділи й категорії сторінки %s — ті самі, що до каталогу",
    (page): void => {
      const actual = sections[page].map(({ id, name, icon, categories }): ExpectedSection => ({
        id,
        name,
        icon: sectionIcon(icon),
        categories: categories.map((category): [string, string, string] => [
          category.id,
          category.name,
          category.tone,
        ]),
      }));

      expect(actual).toEqual(BEFORE_CATALOG[page]);
      expect(
        sections[page].flatMap(({ hidden, categories }): boolean[] => [
          hidden,
          ...categories.map((category): boolean => category.hidden),
        ]),
      ).not.toContain(true);
    },
  );

  it.each(["stocks", "belongings"] as const)(
    "нижня панель сторінки %s показує ті самі розділи в тому самому порядку",
    (page): void => {
      const nav = (pageSections(modules, sections).get(page) ?? []).filter(
        (entry): boolean => entry.path !== SHOPPING_PATH,
      );

      expect(
        nav.map(({ label, icon }): Pick<NavEntry, "label" | "icon"> => ({ label, icon })),
      ).toEqual(
        sections[page].map(({ name, icon }): Pick<NavEntry, "label" | "icon"> => ({
          label: name,
          icon: sectionIcon(icon),
        })),
      );
    },
  );

  it("вбудовані розділи запасів — ті самі, що MODULE_IDS у shared/", (): void => {
    expect([...DEFAULT_SECTION_IDS.stocks].toSorted()).toEqual([...MODULE_IDS].toSorted());
  });

  it("форми розділів пропонують ті самі категорії в тому самому порядку", (): void => {
    const offered = {
      groceries: container.create(GroceriesListViewModel, []).getSnapshot().categories,
      chemicals: container.create(ChemicalsListViewModel, []).getSnapshot().categories,
      pharmacy: container.create(PharmacyListViewModel, []).getSnapshot().categories,
      ...Object.fromEntries(
        sections.belongings.map(({ id }): [string, readonly CategoryOption[]] => [
          id,
          container.create(BelongingsSectionViewModel, [id]).getSnapshot().categories,
        ]),
      ),
    };

    expect(offered).toEqual(
      Object.fromEntries(
        allSections.map((section): [string, CategoryOption[]] => [
          section.id,
          categoryOptions(section),
        ]),
      ),
    );
  });
});
