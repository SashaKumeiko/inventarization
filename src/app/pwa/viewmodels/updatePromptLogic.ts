import type { UpdateStatus } from "../stores/updateStore.ts";

interface UpdatePromptView {
  visible: boolean;
  isUpdating: boolean;
}

/**
 * Чи показувати підказку «Доступна нова версія». Під час оновлення підказка лишається
 * видимою з неактивними кнопками, доки сторінка не перезавантажиться.
 */
export function getUpdatePromptView(status: UpdateStatus): UpdatePromptView {
  const isUpdating = status === "updating";
  return { visible: isUpdating || status === "available", isUpdating };
}
