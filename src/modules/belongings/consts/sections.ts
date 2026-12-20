/**
 * Розділи сторінки «Речі» — значення `module` речей у `items` (REQ-DATA-09, ADR-032), у порядку
 * нижньої панелі (Q-25). Окремо від `MODULE_IDS`: ті — модулі запасів зі статусом і кількістю.
 * Той самий перелік перевіряє `firestore.rules`.
 */
export const BELONGING_SECTIONS = [
  "clothes",
  "hygiene",
  "electronics",
  "documents",
  "toys",
  "otherBelongings",
] as const;
