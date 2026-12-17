export { AViewModel } from "../viewmodels/AViewModel.ts";
export type { AStore } from "../stores/AStore.ts";
export { ASchema } from "../schemas/ASchema.ts";
export { Timestamp } from "firebase/firestore";
export type { AMapper } from "../mappers/AMapper.ts";

export class AService {
  readonly kind = "a";
}
