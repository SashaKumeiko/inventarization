import type { InviteSchema } from "../schemas/invite.ts";

/** Документ запрошення так, як він лежить у Firestore. */
export type InviteDto = (typeof InviteSchema)["Encoded"];
