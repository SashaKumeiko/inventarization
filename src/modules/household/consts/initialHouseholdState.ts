import type { HouseholdState } from "../types/householdState.ts";

export const INITIAL_HOUSEHOLD_STATE: HouseholdState = {
  household: null,
  displayName: null,
  loading: true,
  awaitingServer: false,
  loadError: null,
  creating: false,
  createError: null,
  joinStatus: "input",
};
