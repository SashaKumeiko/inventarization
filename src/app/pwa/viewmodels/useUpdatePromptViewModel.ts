import { uk } from "../../../shared/i18n/uk.ts";
import { getUpdatePromptView } from "./updatePromptLogic.ts";
import { useUpdateStore } from "../stores/updateStore.ts";

export interface UpdatePromptViewModel {
  visible: boolean;
  isUpdating: boolean;
  message: string;
  updateLabel: string;
  dismissLabel: string;
  onUpdate: () => void;
  onDismiss: () => void;
}

/** Підказка про нову версію: оновлення лише за дотиком «Оновити», без примусового перезавантаження. */
export function useUpdatePromptViewModel(): UpdatePromptViewModel {
  const status = useUpdateStore((state) => state.status);
  const applyUpdate = useUpdateStore((state) => state.applyUpdate);
  const dismiss = useUpdateStore((state) => state.dismiss);

  const { visible, isUpdating } = getUpdatePromptView(status);

  return {
    visible,
    isUpdating,
    message: uk.update.available,
    updateLabel: isUpdating ? uk.update.updating : uk.update.action,
    dismissLabel: uk.update.dismiss,
    // Помилку активації store обробляє сам (повертає стан `available`).
    onUpdate: () => {
      void applyUpdate();
    },
    onDismiss: dismiss,
  };
}
