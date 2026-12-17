import type { HouseholdStore } from "../stores/HouseholdStore.ts";
import { uk } from "../../../shared/i18n/uk.ts";
import type { RouterNavigation } from "../../../shared/types/router.ts";
import { ViewModel } from "../../../shared/viewmodel/ViewModel.ts";
import { JOIN_PATH } from "../paths.ts";

export interface OnboardingView {
  documentTitle: string;
  title: string;
  message: string;
  displayNameLabel: string;
  householdNameLabel: string;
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
    const state = this.store.state.getState();
    return {
      documentTitle: uk.household.onboardingDocumentTitle,
      title: uk.household.onboardingTitle,
      message: uk.household.onboardingMessage,
      displayNameLabel: uk.household.displayNameLabel,
      householdNameLabel: uk.household.householdNameLabel,
      createLabel: uk.household.create,
      creatingLabel: uk.household.creating,
      joinLabel: uk.household.join,
      pending: state.creating,
      error: state.error ?? state.loadError,
    };
  }

  readonly create = async (displayName: string, name: string): Promise<string | null> => {
    const shortName = displayName.trim();
    const householdName = name.trim();
    if (!shortName) {
      return uk.household.displayNameRequired;
    }
    if (shortName.length > 40) {
      return uk.household.displayNameTooLong;
    }
    if (!householdName) {
      return uk.household.householdNameRequired;
    }
    if (householdName.length > 60) {
      return uk.household.householdNameTooLong;
    }
    await this.store.createHousehold(shortName, householdName);
    return null;
  };

  readonly openJoin = (): void => {
    void this.router.navigate(JOIN_PATH);
  };
}
