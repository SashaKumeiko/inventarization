import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import type { NewItemDto } from "../../dto/item.ts";
import { PRIORITY_NECESSARY } from "../../consts/priority.ts";
import type { Item } from "../../entities/item.ts";
import { ItemSchema } from "../../schemas/item.ts";
import type { ModuleId } from "../../types/module.ts";
import type { NewInventoryItem } from "../types/inventory.ts";

const decodeItem = Schema.decodeUnknownResult(ItemSchema);

export type InventoryEntry<Category extends string> = Omit<Item, "module" | "category"> & {
  category: Category;
};

/** Перевіряє категорії конкретного модуля й готує нові позиції до запису. */
export class InventoryCategoryMapper<Category extends string> {
  private readonly module: ModuleId;
  private readonly categories: readonly Category[];
  private readonly fallback: Category;

  constructor(module: ModuleId, categories: readonly Category[], fallback: Category) {
    this.module = module;
    this.categories = categories;
    this.fallback = fallback;
  }

  toEntity(id: string, raw: unknown): InventoryEntry<Category> | null {
    const result = decodeItem(raw);
    if (Result.isFailure(result) || result.success.module !== this.module) {
      return null;
    }
    const { module: _module, category, shoppingQuantity, ...fields } = result.success;
    return {
      id,
      ...fields,
      shoppingQuantity: shoppingQuantity ?? 0,
      category: this.categories.find((known): boolean => known === category) ?? this.fallback,
    };
  }

  toDto(item: NewInventoryItem<Category>): NewItemDto {
    return {
      name: item.name,
      module: this.module,
      category: item.category,
      status: item.status,
      priority: PRIORITY_NECESSARY,
      quantity: null,
      shoppingQuantity: 0,
      inCart: false,
      updatedBy: item.updatedBy,
    };
  }
}
