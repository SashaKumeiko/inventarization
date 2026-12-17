export { getFirestore } from "firebase/firestore";
export { Schema } from "effect";
export { AMapper } from "../mappers/AMapper.ts";
export { AService } from "../services/AService.ts";

export interface AApi {
  readonly id: string;
}
export { BaseApi } from "../../../shared/api/BaseApi.ts";
