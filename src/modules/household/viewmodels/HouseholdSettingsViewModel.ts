import { uk } from "../../../shared/i18n/uk.ts";
import { ViewModel } from "../../../shared/viewmodel/ViewModel.ts";
import type { HouseholdStore } from "../stores/HouseholdStore.ts";
import type { InviteShareState, InviteShareStore } from "../stores/InviteShareStore.ts";

/** Символів у групі коду запрошення на екрані: 8 символів читаються як дві групи по 4. */
const CODE_GROUP_LENGTH = 4;

export interface HouseholdSettingsView {
  title: string;
  documentTitle: string;
  /** `null`, поки домогосподарство не відоме: тоді показано лише заголовок. */
  household: {
    name: string;
    /** Код групами для читання; копіюється й надсилається код без пробілів. */
    inviteCodeGroups: readonly string[];
  } | null;
  inviteCodeLabel: string;
  hint: string;
  copyLabel: string;
  shareLabel: string;
  /** Код скопійовано: кнопкою «Копіювати» чи замість системного меню. */
  notice: string | null;
  error: string | null;
}

/**
 * Розділ «Домогосподарство» сторінки «Налаштування» (ADR-035): назва, компактний код запрошення,
 * «Копіювати» й «Поділитися».
 */
export class HouseholdSettingsViewModel extends ViewModel<HouseholdSettingsView> {
  private readonly householdStore: HouseholdStore;
  private readonly inviteShareStore: InviteShareStore;

  constructor(householdStore: HouseholdStore, inviteShareStore: InviteShareStore) {
    super([householdStore.state, inviteShareStore.state]);
    this.householdStore = householdStore;
    this.inviteShareStore = inviteShareStore;
  }

  protected createView(): HouseholdSettingsView {
    const { household } = this.householdStore.state.getState();
    const { result } = this.inviteShareStore.state.getState();
    return {
      title: uk.household.settingsTitle,
      documentTitle: uk.household.settingsDocumentTitle,
      household: household && {
        name: household.name,
        inviteCodeGroups: this.codeGroups(household.inviteCode),
      },
      inviteCodeLabel: uk.household.inviteCodeLabel,
      hint: uk.household.inviteHint,
      copyLabel: uk.household.copy,
      shareLabel: uk.household.share,
      notice: result === "copied" ? uk.household.inviteCopied : null,
      error: this.errorText(result),
    };
  }

  readonly copy = async (): Promise<void> => {
    const { household } = this.householdStore.state.getState();
    if (household) {
      await this.inviteShareStore.copy(household.inviteCode);
    }
  };

  readonly share = async (): Promise<void> => {
    const { household } = this.householdStore.state.getState();
    if (household) {
      const { name, inviteCode } = household;
      await this.inviteShareStore.share(uk.household.invitation(name, inviteCode), inviteCode);
    }
  };

  /**
   * Розділ відкрито: підсумок минулого разу не показуємо, навіть якщо «Копіювати» чи «Поділитися»
   * завершилося вже після виходу з екрана.
   */
  readonly clearResult = (): void => {
    this.inviteShareStore.clear();
  };

  private codeGroups(code: string): string[] {
    return Array.from({ length: Math.ceil(code.length / CODE_GROUP_LENGTH) }, (_, index): string =>
      code.slice(index * CODE_GROUP_LENGTH, (index + 1) * CODE_GROUP_LENGTH),
    );
  }

  private errorText(result: InviteShareState["result"]): string | null {
    if (result === "copyFailed") {
      return uk.household.copyFailed;
    }
    return result === "shareFailed" ? uk.household.shareFailed : null;
  }
}
