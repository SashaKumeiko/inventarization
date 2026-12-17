import { uk } from "../../../shared/i18n/uk.ts";
import { ViewModel } from "../../../shared/viewmodel/ViewModel.ts";
import type { UpdateStore } from "../stores/UpdateStore.ts";

export interface UpdatePromptView {
  visible: boolean;
  isUpdating: boolean;
  message: string;
  updateLabel: string;
  dismissLabel: string;
}

/** Підказка про нову версію: оновлення лише за дотиком «Оновити», без примусового перезавантаження. */
export class UpdatePromptViewModel extends ViewModel<UpdatePromptView> {
  private readonly update: UpdateStore;

  constructor(update: UpdateStore) {
    super([update.state]);
    this.update = update;
  }

  /**
   * Під час оновлення підказка лишається видимою з неактивними кнопками, доки сторінка не
   * перезавантажиться.
   */
  protected createView(): UpdatePromptView {
    const { status } = this.update.state.getState();
    const isUpdating = status === "updating";
    return {
      visible: isUpdating || status === "available",
      isUpdating,
      message: uk.update.available,
      updateLabel: isUpdating ? uk.update.updating : uk.update.action,
      dismissLabel: uk.update.dismiss,
    };
  }

  readonly applyUpdate = (): void => {
    // Помилку активації store обробляє сам (повертає стан `available`).
    void this.update.applyUpdate();
  };

  readonly dismiss = (): void => {
    this.update.dismiss();
  };
}
