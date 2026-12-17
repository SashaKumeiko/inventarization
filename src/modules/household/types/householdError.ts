/**
 * Вид помилки Firestore для тексту в інтерфейсі: `network` — немає з'єднання, `denied` —
 * документа немає або правила не пускають, `unknown` — решта. Деталі — лише в консоль.
 */
export type HouseholdErrorKind = "network" | "denied" | "unknown";
