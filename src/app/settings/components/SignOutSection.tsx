import { useState } from "react";
import { Button } from "../../../shared/ui/Button.tsx";
import type { SignOutView } from "../viewmodels/SettingsViewModel.ts";
import styles from "./SignOutSection.module.css";

/** Кнопка «Вийти» з підтвердженням на місці: перше натискання показує питання і дві кнопки. */
export function SignOutSection({
  label,
  question,
  confirmLabel,
  cancelLabel,
  pending,
  error,
  onSignOut,
}: SignOutView & { onSignOut: () => void }): React.JSX.Element {
  const [confirming, setConfirming] = useState(false);

  return (
    <div className={styles.section}>
      {confirming ? (
        <>
          <p className={styles.question}>{question}</p>
          <div className={styles.actions}>
            <Button disabled={pending} onClick={onSignOut}>
              {confirmLabel}
            </Button>
            <Button variant="secondary" onClick={(): void => setConfirming(false)}>
              {cancelLabel}
            </Button>
          </div>
        </>
      ) : (
        <Button variant="secondary" onClick={(): void => setConfirming(true)}>
          {label}
        </Button>
      )}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
