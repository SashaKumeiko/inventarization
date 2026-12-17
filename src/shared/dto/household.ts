import type { HouseholdSchema } from "../schemas/household.ts";

/** Документ домогосподарства так, як він лежить у Firestore. */
export type HouseholdDto = (typeof HouseholdSchema)["Encoded"];
