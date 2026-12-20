import type { Item } from "../../../shared/entities/item.ts";
import type { TagTone } from "../../../shared/types/badgeTone.ts";
import type { Priority } from "../../../shared/types/priority.ts";
import type { Status } from "../../../shared/types/status.ts";

export interface ShoppingRow {
  module: Item["module"];
  moduleLabel: string;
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
