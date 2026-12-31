import { useState } from "react";
import { Button } from "../../../shared/ui/Button.tsx";
import { FormFeedback } from "../../../shared/ui/FormFeedback.tsx";
import type { CatalogDialogView, SectionsView } from "../types/sectionsView.ts";
import styles from "./ActionsMenu.module.css";

interface ConfirmationProps {
  texts: SectionsView["texts"];
  dialog: Extract<CatalogDialogView, { kind: "confirm" }>;
  /** Повертає текст помилки або `null`, і тоді панель закривається. */
  onConfirm: () => string | null;
  onCancel: () => void;
}

/** Підтвердження видалення: щось змінює лише кнопка «Видалити». */
export function Confirmation({
  texts,
  dialog,
  onConfirm,
  onCancel,
}: ConfirmationProps): React.JSX.Element {
  const [error, setError] = useState<string | null>(null);
  return (
    <div className={styles.actions}>
      <p className={styles.message}>{dialog.message}</p>
      <FormFeedback error={error} />
      {/* Крок панелі замінює кнопку меню, і фокус упав би на <body>: ставимо його на безпечну дію. */}
      {/* oxlint-disable-next-line jsx-a11y/no-autofocus */}
      <Button variant="secondary" autoFocus onClick={onCancel}>
        {texts.cancel}
      </Button>
      <Button
        variant="danger"
        aria-disabled={!dialog.canConfirm}
        onClick={(): void => {
          if (dialog.canConfirm) setError(onConfirm());
        }}
      >
        {texts.delete}
      </Button>
    </div>
  );
}
