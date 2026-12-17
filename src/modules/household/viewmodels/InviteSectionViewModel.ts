import { uk } from "../../../shared/i18n/uk.ts";
import { ViewModel } from "../../../shared/viewmodel/ViewModel.ts";
import type { HouseholdStore } from "../stores/HouseholdStore.ts";
import type { InviteShareStore } from "../stores/InviteShareStore.ts";

export interface InviteSectionView {
  title: string;
  /** `null`, поки домогосподарство не відоме: секції тоді немає. */
  household: { name: string; inviteCode: string } | null;
  inviteCodeLabel: string;
  hint: string;
  shareLabel: string;
  /** Код скопійовано замість системного меню. */
  notice: string | null;
  error: string | null;
}

/** Секція «Домогосподарство» на екрані «Налаштування»: назва, код запрошення й «Поділитися». */
export class InviteSectionViewModel extends ViewModel<InviteSectionView> {
  private readonly householdStore: HouseholdStore;
  private readonly inviteShareStore: InviteShareStore;

  constructor(householdStore: HouseholdStore, inviteShareStore: InviteShareStore) {
    super([householdStore.state, inviteShareStore.state]);
    this.householdStore = householdStore;
    this.inviteShareStore = inviteShareStore;
  }

  protected createView(): InviteSectionView {
    const { household } = this.householdStore.state.getState();
    const { result } = this.inviteShareStore.state.getState();
    return {
      title: uk.household.inviteSectionTitle,
      household: household && { name: household.name, inviteCode: household.inviteCode },
      inviteCodeLabel: uk.household.inviteCodeLabel,
      hint: uk.household.inviteHint,
      shareLabel: uk.household.share,
      notice: result === "copied" ? uk.household.inviteCopied : null,
      error: result === "failed" ? uk.household.shareFailed : null,
    };
  }

  readonly share = async (): Promise<void> => {
    const { household } = this.householdStore.state.getState();
    if (household) {
      const { name, inviteCode } = household;
      await this.inviteShareStore.share(uk.household.invitation(name, inviteCode), inviteCode);
    }
  };

  /**
   * Секцію відкрито: підсумок минулого разу не показуємо, навіть якщо «Поділитися» завершилося
   * вже після виходу з екрана.
   */
  readonly clearResult = (): void => {
    this.inviteShareStore.clear();
  };
}
