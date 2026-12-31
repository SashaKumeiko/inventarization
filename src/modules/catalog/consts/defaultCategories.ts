import { uk } from "../../../shared/i18n/uk.ts";
import type { CategoryTone, DefaultCategoryId, DefaultSectionId } from "../types/catalog.ts";

/** «Інше»: є в кожному розділі, зокрема власному, навіть без документа (ADR-038). */
export const OTHER_CATEGORY_ID = "other";

/** Вбудовані категорії кожного розділу в типовому порядку. Той самий перелік — у `firestore.rules`. */
export const DEFAULT_CATEGORY_IDS = {
  groceries: [
    "produce",
    "meatFish",
    "dairy",
    "bread",
    "grains",
    "preserves",
    "drinks",
    "sweets",
    "saucesSpices",
    "vegan",
    "babyFood",
    "babyDrinks",
    "other",
  ],
  chemicals: ["laundry", "kitchen", "bathroom", "cleaning", "childCare", "babyLaundry", "other"],
  pharmacy: [
    "pain",
    "fever",
    "antiseptics",
    "dressings",
    "allergy",
    "stomach",
    "skin",
    "vitamins",
    "child",
    "other",
  ],
  clothes: ["outerwear", "everyday", "underwear", "sport", "shoes", "other"],
  hygiene: ["care", "cosmetics", "appliances", "other"],
  electronics: ["chargers", "gadgets", "other"],
  documents: ["identity", "insurance", "tickets", "cards", "other"],
  toys: ["plush", "construction", "boardGames", "outdoor", "other"],
  otherBelongings: ["bags", "accessories", "leisure", "other"],
} as const;

export const DEFAULT_CATEGORY_NAMES: {
  [S in DefaultSectionId]: Record<DefaultCategoryId<S>, string>;
} = {
  groceries: uk.categories.groceries,
  chemicals: uk.categories.chemicals,
  pharmacy: uk.categories.pharmacy,
  clothes: uk.categories.belongings,
  hygiene: uk.categories.belongings,
  electronics: uk.categories.belongings,
  documents: uk.categories.belongings,
  toys: uk.categories.belongings,
  otherBelongings: uk.categories.belongings,
};

/** Колір плашки: у речей сусідні категорії розділу — різні, «Інше» всюди нейтральне. */
export const DEFAULT_CATEGORY_TONES: {
  [S in DefaultSectionId]: Record<DefaultCategoryId<S>, CategoryTone>;
} = {
  groceries: {
    produce: "cyan",
    meatFish: "pink",
    dairy: "blue",
    bread: "blue",
    grains: "blue",
    preserves: "violet",
    drinks: "cyan",
    sweets: "pink",
    saucesSpices: "violet",
    vegan: "cyan",
    babyFood: "blue",
    babyDrinks: "blue",
    other: "neutral",
  },
  chemicals: {
    laundry: "blue",
    kitchen: "violet",
    bathroom: "cyan",
    cleaning: "pink",
    childCare: "blue",
    babyLaundry: "blue",
    other: "neutral",
  },
  pharmacy: {
    pain: "blue",
    fever: "pink",
    antiseptics: "cyan",
    dressings: "violet",
    allergy: "violet",
    stomach: "blue",
    skin: "pink",
    vitamins: "cyan",
    child: "blue",
    other: "neutral",
  },
  clothes: {
    outerwear: "blue",
    everyday: "cyan",
    underwear: "violet",
    sport: "pink",
    shoes: "blue",
    other: "neutral",
  },
  hygiene: { care: "cyan", cosmetics: "pink", appliances: "violet", other: "neutral" },
  electronics: { chargers: "blue", gadgets: "violet", other: "neutral" },
  documents: {
    identity: "blue",
    insurance: "cyan",
    tickets: "violet",
    cards: "pink",
    other: "neutral",
  },
  toys: {
    plush: "pink",
    construction: "blue",
    boardGames: "violet",
    outdoor: "cyan",
    other: "neutral",
  },
  otherBelongings: { bags: "blue", accessories: "pink", leisure: "cyan", other: "neutral" },
};
