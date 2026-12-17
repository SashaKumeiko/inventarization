import { useState } from "react";
import { Button } from "../../../shared/ui/Button.tsx";
import screen from "../../../shared/ui/standaloneScreen.module.css";
import { useViewModel } from "../../../shared/viewmodel/useViewModel.ts";
import { OnboardingViewModel } from "../viewmodels/OnboardingViewModel.ts";
import styles from "./OnboardingScreen.module.css";

/** Перший екран для користувача без профілю домогосподарства. */
export function OnboardingScreen() {
  const [view, vm] = useViewModel(OnboardingViewModel);
  const [displayName, setDisplayName] = useState("");
  const [householdName, setHouseholdName] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  return (
    <main className={styles.screen}>
      <title>{view.documentTitle}</title>
      <h1 className={screen.title}>{view.title}</h1>
      <p className={screen.message}>{view.message}</p>
      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          void vm.create(displayName, householdName).then(setValidationError);
        }}
      >
        <label className={styles.field}>
          {view.displayNameLabel}
          <input
            className={styles.input}
            autoComplete="name"
            maxLength={40}
            required
            value={displayName}
            onChange={(event) => {
              setDisplayName(event.currentTarget.value);
              setValidationError(null);
            }}
          />
        </label>
        <label className={styles.field}>
          {view.householdNameLabel}
          <input
            className={styles.input}
            autoComplete="organization"
            maxLength={60}
            required
            value={householdName}
            onChange={(event) => {
              setHouseholdName(event.currentTarget.value);
              setValidationError(null);
            }}
          />
        </label>
        <Button type="submit" disabled={view.pending} aria-busy={view.pending}>
          {view.pending ? view.creatingLabel : view.createLabel}
        </Button>
      </form>
      <Button variant="secondary" onClick={vm.openJoin}>
        {view.joinLabel}
      </Button>
      {(validationError ?? view.error) && (
        <p className={styles.error} role="alert">
          {validationError ?? view.error}
        </p>
      )}
    </main>
  );
}
