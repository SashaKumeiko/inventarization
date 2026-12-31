/** Чому категорію зараз не можна видалити. */
export type CategoryRemovalObstacle = "permanent" | "itemsUnknown" | "tooManyItems";

/** Чому розділ зараз не можна видалити; вбудований — ніколи. */
export type SectionRemovalObstacle = "permanent" | "notEmpty" | "lastVisible" | "itemsUnconfirmed";
