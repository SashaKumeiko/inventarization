import type { UserProfileSchema } from "../schemas/userProfile.ts";

/** Документ профілю так, як він лежить у Firestore. */
export type UserProfileDto = (typeof UserProfileSchema)["Encoded"];
