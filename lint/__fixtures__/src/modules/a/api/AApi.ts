export { getFirestore } from "firebase/firestore";
export { Schema } from "effect";
export { AMapper } from "../mappers/AMapper.ts";

export interface AApi {
  readonly id: string;
}
