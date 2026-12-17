/**
 * Стани екрана приєднання: `notFound` — запрошення немає або доступ до нього заборонено;
 * `offline` — немає з'єднання; `failed` — інша помилка.
 */
export type JoinStatus = "input" | "checking" | "success" | "notFound" | "offline" | "failed";
