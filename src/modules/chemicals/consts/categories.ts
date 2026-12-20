/**
 * Категорії хімії (REQ-CHEM-01) у порядку показу; доменна константа модуля (ADR-025).
 * Той самий перелік перевіряє `firestore.rules`, підписи — `uk.categories.chemicals`.
 */
export const CHEMICAL_CATEGORIES = [
  "laundry",
  "kitchen",
  "bathroom",
  "cleaning",
  "childCare",
  "babyLaundry",
  "other",
] as const;
