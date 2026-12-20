import type { BELONGING_CATEGORIES } from "../consts/categories.ts";
import type { BELONGING_SECTIONS } from "../consts/sections.ts";

/** Розділ речей — значення поля `module`. */
export type BelongingSection = (typeof BELONGING_SECTIONS)[number];

/** Категорія будь-якого розділу; відповідність розділу перевіряють маппер і `firestore.rules`. */
export type BelongingCategory = (typeof BELONGING_CATEGORIES)[BelongingSection][number];
