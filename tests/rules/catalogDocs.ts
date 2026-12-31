import type { FieldValue } from "firebase/firestore";
import { household, past, stamp } from "./helpers.ts";

export const sections = "households/h1/sections";
export const categories = "households/h1/categories";
export const items = "households/h1/items";

/** Id у форматі автоматичного id Firestore: 20 латинських літер і цифр. */
export const autoId = (name: string): string => name.padEnd(20, "0");

/** Власні розділи h1: запасів і речей. */
export const STOCK_SECTION = autoId("Garden");
export const BELONGING_SECTION = autoId("Books");
/** Власна категорія: є в кожному власному розділі й у вбудованому `chemicals`. */
export const CATEGORY = autoId("Pool");

interface Stamp {
  updatedAt: FieldValue;
  updatedBy: string;
}

export const newSection = (
  uid: string,
  page = "stocks",
): Stamp & { page: string; name: string; icon: string; order: number; hidden: boolean } => ({
  page,
  name: "Дача",
  icon: "sprout",
  order: 1.5,
  hidden: false,
  ...stamp(uid),
});

export const newCategory = (
  uid: string,
  sectionId = STOCK_SECTION,
): Stamp & { sectionId: string; name: string; tone: string; order: number; hidden: boolean } => ({
  sectionId,
  name: "Басейн",
  tone: "cyan",
  order: 1.5,
  hidden: false,
  ...stamp(uid),
});

export const newStock = (
  uid: string,
  module = STOCK_SECTION,
  category = CATEGORY,
): Stamp & { name: string; module: string; category: string; status: string } => ({
  name: "Добриво",
  module,
  category,
  status: "low",
  ...stamp(uid),
});

export const newBelonging = (
  uid: string,
  module = BELONGING_SECTION,
  category = CATEGORY,
): Stamp & { name: string; module: string; category: string } => ({
  name: "Книга",
  module,
  category,
  ...stamp(uid),
});

/** h1: учасниця alice, власні розділи й категорії; bob — учасник іншого домогосподарства h2. */
export const catalogSeed = (): Record<string, object> => ({
  "households/h1": household("alice"),
  "households/h2": household("bob"),
  [`${sections}/${STOCK_SECTION}`]: { ...newSection("alice"), updatedAt: past },
  [`${sections}/${BELONGING_SECTION}`]: { ...newSection("alice", "belongings"), updatedAt: past },
  ...Object.fromEntries(
    [STOCK_SECTION, BELONGING_SECTION, "chemicals"].map((sectionId): [string, object] => [
      `${categories}/${sectionId}_${CATEGORY}`,
      { ...newCategory("alice", sectionId), updatedAt: past },
    ]),
  ),
});
