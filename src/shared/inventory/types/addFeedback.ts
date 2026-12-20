export type AddStatus = "idle" | "adding" | "saved" | "syncing" | "offline";

export interface AddFeedback {
  status: AddStatus;
  addedName: string | null;
  requestId: number;
}
