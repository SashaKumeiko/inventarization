import { uk } from "../../../shared/i18n/uk.ts";
import { ViewModel } from "../../../shared/viewmodel/ViewModel.ts";
import { INVITE_CODE_ALPHABET } from "../utils/inviteCode.ts";
import type { HouseholdStore } from "../stores/HouseholdStore.ts";
import type { JoinStatus } from "../types/joinStatus.ts";

export interface JoinView {
  documentTitle: string;
  title: string;
  displayNameLabel: string;
  inviteCodeLabel: string;
  joinLabel: string;
  joiningLabel: string;
  backLabel: string;
  status: JoinStatus;
  error: string | null;
  successMessage: string | null;
}

/** Нормалізує код і виконує приєднання; повідомлення не розкривають причину відмови Firestore. */
export class JoinViewModel extends ViewModel<JoinView> {
  private readonly store: HouseholdStore;

  constructor(store: HouseholdStore) {
    super([store.state]);
    this.store = store;
  }

  protected createView(): JoinView {
    const status = this.store.state.getState().joinStatus;
    return {
      documentTitle: uk.household.joinDocumentTitle,
      title: uk.household.joinTitle,
      displayNameLabel: uk.household.displayNameLabel,
      inviteCodeLabel: uk.household.inviteCodeLabel,
      joinLabel: uk.household.joinAction,
      joiningLabel: uk.household.joining,
      backLabel: uk.household.backToOnboarding,
      status,
      error: status === "error" ? uk.household.inviteNotFound : null,
      successMessage: status === "success" ? uk.household.joinSuccess : null,
    };
  }

  readonly join = async (displayName: string, code: string): Promise<string | null> => {
    const shortName = displayName.trim();
    if (!shortName) {
      return uk.household.displayNameRequired;
    }
    if (shortName.length > 40) {
      return uk.household.displayNameTooLong;
    }

    const normalizedCode = code.trim().toUpperCase();
    if (
      normalizedCode.length !== 8 ||
      !Array.from(normalizedCode).every((character) => INVITE_CODE_ALPHABET.includes(character))
    ) {
      this.store.setJoinError();
      return null;
    }

    await this.store.joinHousehold(shortName, normalizedCode);
    return null;
  };

  readonly clearStatus = (): void => {
    this.store.clearJoinStatus();
  };
}
