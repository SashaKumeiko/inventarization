import type { ItemSchema } from "../schemas/item.ts";

/** Документ позиції так, як він лежить у Firestore (`updatedAt` — `Timestamp`). */
export type ItemDto = (typeof ItemSchema)["Encoded"];

/** Документ нової позиції без службового часу: `updatedAt: serverTimestamp()` ставить api. */
export type NewItemDto = Omit<ItemDto, "updatedAt">;
