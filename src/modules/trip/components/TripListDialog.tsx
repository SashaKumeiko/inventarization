import { useLayoutEffect, useRef } from "react";
import { Button } from "../../../shared/ui/Button.tsx";
import { FormFeedback } from "../../../shared/ui/FormFeedback.tsx";
import { Sheet } from "../../../shared/ui/Sheet.tsx";
import type { TripDialogView, TripMenuAction, TripScreenView } from "../types/tripScreenView.ts";
import { TripActionButton } from "./TripActionButton.tsx";
import { TripListNameForm } from "./TripListNameForm.tsx";
import styles from "./TripListDialog.module.css";

interface TripListDialogProps {
  texts: TripScreenView["texts"];
  dialog: TripDialogView;
  /** «Розархівувати» неактивне, коли активних 10. */
  activeLimit: TripMenuAction;
  nameMaxLength: number;
  /** Повертає текст помилки або `null`, і тоді панель закривається. */
  onSave: (name: string) => string | null;
  onRename: () => void;
  onArchive: () => void;
  onUnarchive: () => void;
  onDelete: () => void;
  onConfirmDelete: () => void;
  onConfirmArchive: () => void;
  onClose: () => void;
}

/**
 * Панель «Новий список» чи меню [⋯] списку з його кроками: назва, підтвердження видалення чи
 * заміни найстарішого в архіві. Відкривається, коли з'являється, і закривається хрестиком,
 * Escape чи дотиком поза нею.
 */
export function TripListDialog({
  texts,
  dialog,
  activeLimit,
  nameMaxLength,
  onSave,
  onRename,
  onArchive,
  onUnarchive,
  onDelete,
  onConfirmDelete,
  onConfirmArchive,
  onClose,
}: TripListDialogProps): React.JSX.Element {
  const ref = useRef<HTMLDialogElement>(null);

  // До ефектів форми: у закритій панелі поле назви не отримало б фокуса.
  useLayoutEffect((): void => {
    ref.current?.showModal();
  }, []);

  // Збережена панель зникає з DOM, а фокус на кнопку, що її відкрила, повертає лише close().
  const save = (name: string): string | null => {
    const error = onSave(name);
    if (error === null) {
      ref.current?.close();
    }
    return error;
  };

  return (
    <Sheet ref={ref} title={dialog.title} closable onClose={onClose}>
      {(dialog.kind === "create" || dialog.kind === "copy" || dialog.kind === "rename") && (
        <TripListNameForm
          key={dialog.kind}
          texts={texts}
          initialName={dialog.name}
          submitLabel={dialog.kind === "rename" ? texts.save : texts.create}
          nameMaxLength={nameMaxLength}
          allowUnchanged={dialog.kind === "copy"}
          onSave={save}
        />
      )}
      {dialog.kind === "menu" && (
        <div key={dialog.kind} className={styles.actions}>
          {dialog.archived ? (
            <TripActionButton variant="secondary" action={activeLimit} onClick={onUnarchive}>
              {texts.unarchive}
            </TripActionButton>
          ) : (
            <>
              <Button variant="secondary" onClick={onRename}>
                {texts.rename}
              </Button>
              <TripActionButton variant="secondary" action={dialog.archive} onClick={onArchive}>
                {texts.archive}
              </TripActionButton>
            </>
          )}
          <Button variant="danger" onClick={onDelete}>
            {texts.delete}
          </Button>
          <FormFeedback error={dialog.refused} />
        </div>
      )}
      {(dialog.kind === "confirmDelete" || dialog.kind === "confirmArchive") && (
        <div key={dialog.kind} className={styles.actions}>
          <p className={styles.question}>{dialog.question}</p>
          <FormFeedback error={dialog.refused} />
          {/* Новий крок панелі замінює кнопку меню, і фокус упав би на <body>: ставимо його на безпечну дію. */}
          {/* oxlint-disable-next-line jsx-a11y/no-autofocus */}
          <Button variant="secondary" autoFocus onClick={onClose}>
            {texts.cancel}
          </Button>
          <Button
            variant="danger"
            onClick={dialog.kind === "confirmDelete" ? onConfirmDelete : onConfirmArchive}
          >
            {dialog.kind === "confirmDelete" ? texts.delete : texts.confirm}
          </Button>
        </div>
      )}
    </Sheet>
  );
}
