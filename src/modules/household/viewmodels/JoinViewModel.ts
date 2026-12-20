import { uk } from "../../../shared/i18n/uk.ts";
import type { RouterNavigation } from "../../../shared/types/router.ts";
import { ViewModel } from "../../../shared/viewmodel/ViewModel.ts";
import { INVITE_CODE_INPUT_MAX_LENGTH } from "../consts/inviteCode.ts";
import { JOIN_MESSAGES } from "../consts/joinMessages.ts";
import { DISPLAY_NAME_MAX_LENGTH } from "../consts/names.ts";
import { ONBOARDING_PATH } from "../paths.ts";
import type { HouseholdStore } from "../stores/HouseholdStore.ts";
import type { JoinMessage } from "../types/joinMessage.ts";
import { isInviteCode, normalizeInviteCode } from "../utils/inviteCode.ts";
import { displayNameError } from "../utils/names.ts";

export interface JoinView {
  documentTitle: string;
  title: string;
  displayNameLabel: string;
  displayNameMaxLength: number;
  inviteCodeLabel: string;
  inviteCodeMaxLength: number;
  joinLabel: string;
  backLabel: string;
  checking: boolean;
  message: JoinMessage | null;
}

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
      backLabel: uk.household.backToOnboarding,
      checking: status === "checking",
      message: JOIN_MESSAGES[status],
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
