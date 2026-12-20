/**
 * Категорії кожного розділу речей (Q-23) у порядку показу; у кожного розділу є `"other"`.
 * Той самий перелік перевіряє `firestore.rules`.
 */
export const BELONGING_CATEGORIES = {
  clothes: ["outerwear", "everyday", "underwear", "sport", "shoes", "other"],
  hygiene: ["care", "cosmetics", "appliances", "other"],
  electronics: ["chargers", "gadgets", "other"],
  documents: ["identity", "insurance", "tickets", "cards", "other"],
  toys: ["plush", "construction", "boardGames", "outdoor", "other"],
  otherBelongings: ["bags", "accessories", "leisure", "other"],
} as const;
