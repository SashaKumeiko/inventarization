import { useState } from "react";
import { Button } from "../../../shared/ui/Button.tsx";
import screen from "../../../shared/ui/standaloneScreen.module.css";
import { useViewModel } from "../../../shared/viewmodel/useViewModel.ts";
import { JoinViewModel } from "../viewmodels/JoinViewModel.ts";
import styles from "./HouseholdForm.module.css";
import { TextField } from "./TextField.tsx";

/** Екран приєднання за точним кодом запрошення. */
export function JoinScreen(): React.JSX.Element {
  const [view, vm] = useViewModel(JoinViewModel);
  const [displayName, setDisplayName] = useState("");
  const [code, setCode] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const message = validationError ? { text: validationError, isError: true } : view.message;

  return (
    <main className={styles.screen}>
      <title>{view.documentTitle}</title>
      <h1 className={screen.title}>{view.title}</h1>
      <form
        className={styles.form}
        onSubmit={(event): void => {
          event.preventDefault();
          setValidationError(null);
          void vm.join(displayName, code).then(setValidationError);
        }}
      >
        <TextField
          label={view.displayNameLabel}
          autoComplete="name"
          maxLength={view.displayNameMaxLength}
          value={displayName}
          onChange={(value): void => {
            setDisplayName(value);
            vm.clearStatus();
            setValidationError(null);
          }}
        />
        <TextField
          label={view.inviteCodeLabel}
          autoCapitalize="characters"
          autoComplete="off"
          maxLength={view.inviteCodeMaxLength}
          value={code}
          onChange={(value): void => {
            setCode(value);
            vm.clearStatus();
            setValidationError(null);
          }}
        />
        <Button type="submit" disabled={view.checking} aria-busy={view.checking}>
          {view.checking ? view.joiningLabel : view.joinLabel}
        </Button>
      </form>
      <Button variant="secondary" onClick={vm.back}>
        {view.backLabel}
      </Button>
      {message && (
        <p
          className={message.isError ? styles.error : undefined}
          role={message.isError ? "alert" : "status"}
        >
          {message.text}
        </p>
      )}
    </main>
  );
}
