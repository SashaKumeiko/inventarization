import type { GROCERY_CATEGORIES } from "../consts/categories.ts";

export type GroceryCategory = (typeof GROCERY_CATEGORIES)[number];
