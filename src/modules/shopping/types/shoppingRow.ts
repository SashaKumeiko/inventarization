import type { TagTone } from "../../../shared/types/badgeTone.ts";
import type { ItemModuleView } from "../../../shared/types/itemModuleView.ts";
import type { Priority } from "../../../shared/types/priority.ts";
import type { Status } from "../../../shared/types/status.ts";

export interface ShoppingRow {
  /** Розділ позиції з каталогу, зокрема прихований; невідомий — «Інше». */
  module: ItemModuleView;
  priority: Priority;
  id: string;
  name: string;
  status: Status;
  quantity: number | null;
  quantityLabel: string;
  statusLabel: string;
  categoryLabel: string;
  categoryTone: TagTone;
  inCart: boolean;
  cartToggleLabel: string;
}
