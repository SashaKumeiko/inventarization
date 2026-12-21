import { query, where } from "firebase/firestore";
import { ItemsApi } from "../../../shared/api/ItemsApi.ts";
import type { RawDocuments } from "../../../shared/types/rawDocuments.ts";
import { BELONGING_SECTIONS } from "../consts/sections.ts";
import type { BelongingChangesDto, NewBelongingDto } from "../dto/belonging.ts";

/**
 * Речі всіх розділів одним запитом (ADR-032). Додавання, зміна лише назви й категорії (`updateItem`),
 * видалення й очікування записів — у базовому `ItemsApi`; `setStatus` належить лише `StockItemsApi`.
 */
export class BelongingsApi extends ItemsApi<NewBelongingDto, BelongingChangesDto> {
  subscribe(
    householdId: string,
    onChange: (snapshot: RawDocuments) => void,
    onError: (error: unknown) => void,
  ): () => void {
    return this.subscribeToQuery(
      query(this.items(householdId), where("module", "in", BELONGING_SECTIONS)),
      onChange,
      onError,
    );
  }
}
