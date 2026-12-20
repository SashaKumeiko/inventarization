import { query, where } from "firebase/firestore";
import { ItemsApi } from "../../../shared/api/ItemsApi.ts";
import type { RawItems } from "../../../shared/types/rawItems.ts";
import { BELONGING_SECTIONS } from "../consts/sections.ts";
import type { BelongingChangesDto, NewBelongingDto } from "../dto/belonging.ts";

/**
 * Речі всіх розділів одним запитом (ADR-032). Додавання, зміна лише назви й категорії (`updateItem`),
 * видалення й очікування записів — у базовому `ItemsApi`; `setStatus` речам не потрібен, правила
 * його відхиляють.
 */
export class BelongingsApi extends ItemsApi<NewBelongingDto, BelongingChangesDto> {
  subscribe(
    householdId: string,
    onChange: (snapshot: RawItems) => void,
    onError: (error: unknown) => void,
  ): () => void {
    return this.subscribeToQuery(
      query(this.items(householdId), where("module", "in", BELONGING_SECTIONS)),
      onChange,
      onError,
    );
  }
}
