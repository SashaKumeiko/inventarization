import { useState } from "react";
import { Button } from "../../../shared/ui/Button.tsx";
import screen from "../../../shared/ui/standaloneScreen.module.css";
import { useViewModel } from "../../../shared/viewmodel/useViewModel.ts";
import { OnboardingViewModel } from "../viewmodels/OnboardingViewModel.ts";
import styles from "./HouseholdForm.module.css";
import { TextField } from "./TextField.tsx";

/** Перший екран для користувача без профілю домогосподарства. */
export function OnboardingScreen(): React.JSX.Element {
  const [view, vm] = useViewModel(OnboardingViewModel);
  const [displayName, setDisplayName] = useState("");
  const [householdName, setHouseholdName] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const error = validationError ?? view.error;

  return (
    <main className={styles.screen}>
      <title>{view.documentTitle}</title>
      <h1 className={screen.title}>{view.title}</h1>
      <p className={screen.message}>{view.message}</p>
      <form
        className={styles.form}
        onSubmit={(event): void => {
          event.preventDefault();
          void vm.create(displayName, householdName).then(setValidationError);
        }}
      >
        <TextField
          label={view.displayNameLabel}
          autoComplete="name"
          maxLength={view.displayNameMaxLength}
          value={displayName}
          onChange={(value): void => {
            setDisplayName(value);
            setValidationError(null);
          }}
        />
        <TextField
          label={view.householdNameLabel}
          autoComplete="organization"
          maxLength={view.householdNameMaxLength}
          value={householdName}
          onChange={(value): void => {
            setHouseholdName(value);
            setValidationError(null);
          }}
        />
        <Button type="submit" disabled={view.pending} aria-busy={view.pending}>
          {view.pending ? view.creatingLabel : view.createLabel}
        </Button>
      </form>
      <Button variant="secondary" onClick={vm.openJoin}>
        {view.joinLabel}
      </Button>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </main>
  );
}
