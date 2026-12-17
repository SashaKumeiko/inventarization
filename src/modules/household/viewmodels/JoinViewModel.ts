import { uk } from "../../../shared/i18n/uk.ts";
import type { RouterNavigation } from "../../../shared/types/router.ts";
import { ViewModel } from "../../../shared/viewmodel/ViewModel.ts";
import { INVITE_CODE_INPUT_MAX_LENGTH } from "../consts/inviteCode.ts";
import { DISPLAY_NAME_MAX_LENGTH } from "../consts/names.ts";
import { ONBOARDING_PATH } from "../paths.ts";
import type { HouseholdStore } from "../stores/HouseholdStore.ts";
import type { JoinStatus } from "../types/joinStatus.ts";
import { isInviteCode, normalizeInviteCode } from "../utils/inviteCode.ts";
import { displayNameError } from "../utils/names.ts";

/** Повідомлення під формою: помилка — з `role="alert"`, успіх — з `role="status"`. */
export interface JoinMessage {
  text: string;
  isError: boolean;
}

export interface JoinView {
  documentTitle: string;
  title: string;
  displayNameLabel: string;
  displayNameMaxLength: number;
  inviteCodeLabel: string;
  inviteCodeMaxLength: number;
  joinLabel: string;
  joiningLabel: string;
  backLabel: string;
  checking: boolean;
  message: JoinMessage | null;
}

const statusMessages: Record<JoinStatus, JoinMessage | null> = {
  input: null,
  checking: null,
  success: { text: uk.household.joinSuccess, isError: false },
  notFound: { text: uk.household.inviteNotFound, isError: true },
  offline: { text: uk.household.noConnection, isError: true },
  failed: { text: uk.household.joinFailed, isError: true },
};

/**
 * Нормалізує код і виконує приєднання. «Код не знайдено» — лише коли запрошення немає чи доступ
 * до нього заборонено; технічних причин відмови Firestore екран не показує.
 */
export class JoinViewModel extends ViewModel<JoinView> {
  private readonly store: HouseholdStore;
  private readonly router: RouterNavigation;

  constructor(store: HouseholdStore, router: RouterNavigation) {
    super([store.state]);
    this.store = store;
    this.router = router;
  }

  protected createView(): JoinView {
    const status = this.store.state.getState().joinStatus;
    return {
      documentTitle: uk.household.joinDocumentTitle,
      title: uk.household.joinTitle,
      displayNameLabel: uk.household.displayNameLabel,
      displayNameMaxLength: DISPLAY_NAME_MAX_LENGTH,
      inviteCodeLabel: uk.household.inviteCodeLabel,
      inviteCodeMaxLength: INVITE_CODE_INPUT_MAX_LENGTH,
      joinLabel: uk.household.joinAction,
      joiningLabel: uk.household.joining,
      backLabel: uk.household.backToOnboarding,
      checking: status === "checking",
      message: statusMessages[status],
    };
  }

  /**
   * Повертає текст помилки валідації або `null`, якщо дію передано store. Код неправильного
   * формату отримує те саме «Код не знайдено», що й невідомий.
   */
  readonly join = async (displayName: string, code: string): Promise<string | null> => {
    const shortName = displayName.trim();
    const nameError = displayNameError(shortName);
    if (nameError) {
      return nameError;
    }
    const normalizedCode = normalizeInviteCode(code);
    if (!isInviteCode(normalizedCode)) {
      return uk.household.inviteNotFound;
    }
    await this.store.joinHousehold(shortName, normalizedCode);
    return null;
  };

  readonly clearStatus = (): void => {
    this.store.clearJoinStatus();
  };

  readonly back = (): void => {
    void this.router.navigate(ONBOARDING_PATH);
  };
}
