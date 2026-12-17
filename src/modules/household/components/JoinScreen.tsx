import { useState } from "react";
import { Link } from "react-router";
import { Button } from "../../../shared/ui/Button.tsx";
import screen from "../../../shared/ui/standaloneScreen.module.css";
import { useViewModel } from "../../../shared/viewmodel/useViewModel.ts";
import { JoinViewModel } from "../viewmodels/JoinViewModel.ts";
import styles from "./OnboardingScreen.module.css";

/** Екран приєднання за точним кодом запрошення. */
export function JoinScreen() {
  const [view, vm] = useViewModel(JoinViewModel);
  const [displayName, setDisplayName] = useState("");
  const [code, setCode] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  return (
    <main className={styles.screen}>
      <title>{view.documentTitle}</title>
      <h1 className={screen.title}>{view.title}</h1>
      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          setValidationError(null);
          void vm.join(displayName, code).then(setValidationError);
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
              vm.clearStatus();
              setValidationError(null);
            }}
          />
        </label>
        <label className={styles.field}>
          {view.inviteCodeLabel}
          <input
            className={styles.input}
            autoCapitalize="characters"
            autoComplete="off"
            maxLength={32}
            required
            value={code}
            onChange={(event) => {
              setCode(event.currentTarget.value);
              vm.clearStatus();
              setValidationError(null);
            }}
          />
        </label>
        <Button
          type="submit"
          disabled={view.status === "checking"}
          aria-busy={view.status === "checking"}
        >
          {view.status === "checking" ? view.joiningLabel : view.joinLabel}
        </Button>
      </form>
      <Link to="/onboarding">{view.backLabel}</Link>
      {(validationError ?? view.error ?? view.successMessage) && (
        <p
          className={view.status === "error" || validationError ? styles.error : undefined}
          role={
            view.status === "checking"
              ? undefined
              : view.status === "error" || validationError
                ? "alert"
                : "status"
          }
        >
          {validationError ?? view.error ?? view.successMessage}
        </p>
      )}
    </main>
  );
}
