import type { HouseholdStore } from "../stores/HouseholdStore.ts";
import { uk } from "../../../shared/i18n/uk.ts";
import type { RouterNavigation } from "../../../shared/types/router.ts";
import { ViewModel } from "../../../shared/viewmodel/ViewModel.ts";
import { DISPLAY_NAME_MAX_LENGTH, HOUSEHOLD_NAME_MAX_LENGTH } from "../consts/names.ts";
import { JOIN_PATH } from "../paths.ts";
import { displayNameError, householdNameError } from "../utils/names.ts";

export interface OnboardingView {
  documentTitle: string;
  title: string;
  message: string;
  displayNameLabel: string;
  displayNameMaxLength: number;
  householdNameLabel: string;
  householdNameMaxLength: number;
  createLabel: string;
  creatingLabel: string;
  joinLabel: string;
  pending: boolean;
  error: string | null;
}

/** Валідація й створення домогосподарства; міжекранна навігація — через переданий роутер. */
export class OnboardingViewModel extends ViewModel<OnboardingView> {
  private readonly store: HouseholdStore;
  private readonly router: RouterNavigation;

  constructor(store: HouseholdStore, router: RouterNavigation) {
    super([store.state]);
    this.store = store;
    this.router = router;
  }

  protected createView(): OnboardingView {
    const { creating, createError } = this.store.state.getState();
    return {
      documentTitle: uk.household.onboardingDocumentTitle,
      title: uk.household.onboardingTitle,
      message: uk.household.onboardingMessage,
      displayNameLabel: uk.household.displayNameLabel,
      displayNameMaxLength: DISPLAY_NAME_MAX_LENGTH,
      householdNameLabel: uk.household.householdNameLabel,
      householdNameMaxLength: HOUSEHOLD_NAME_MAX_LENGTH,
      createLabel: uk.household.create,
      creatingLabel: uk.household.creating,
      joinLabel: uk.household.join,
      pending: creating,
      error:
        createError === null
          ? null
          : createError === "network"
            ? uk.household.noConnection
            : uk.household.createFailed,
    };
  }

  /** Повертає текст помилки валідації або `null`, якщо дію передано store. */
  readonly create = async (displayName: string, name: string): Promise<string | null> => {
    const shortName = displayName.trim();
    const householdName = name.trim();
    const invalid = displayNameError(shortName) ?? householdNameError(householdName);
    if (invalid) {
      return invalid;
    }
    await this.store.createHousehold(shortName, householdName);
    return null;
  };

  /** Екран приєднання щоразу відкривається з чистим станом. */
  readonly openJoin = (): void => {
    this.store.clearJoinStatus();
    void this.router.navigate(JOIN_PATH);
  };
}
