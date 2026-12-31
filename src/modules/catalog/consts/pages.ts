/**
 * Сторінки, до яких належать розділи (REQ-DATA-12): від сторінки залежить форма позиції — запас чи
 * річ. Такий самий перелік — у `firestore.rules`.
 */
export const CATALOG_PAGES = ["stocks", "belongings"] as const;
