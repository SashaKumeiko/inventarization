import type { AApi } from "../api/AApi.ts";
import { AMapper } from "../mappers/AMapper.ts";
export { AViewModel } from "../viewmodels/AViewModel.ts";

export class AStore {
  readonly api: AApi | null = null;
  mapper = new AMapper();
  #ticks = 0;
  readonly tick = (): number => {
    this.#ticks += 1;
    return this.#ticks;
  };
}
export { BaseApi } from "../../../shared/api/BaseApi.ts";
