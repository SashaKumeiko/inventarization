import { useLayoutEffect } from "react";
import { Button } from "../../../shared/ui/Button.tsx";
import { useViewModel } from "../../../shared/viewmodel/useViewModel.ts";
import { InviteSectionViewModel } from "../viewmodels/InviteSectionViewModel.ts";
import styles from "./InviteSection.module.css";

/** Секція екрана «Налаштування»: назва домогосподарства й код запрошення. */
export function InviteSection(): React.JSX.Element | null {
  const [view, vm] = useViewModel(InviteSectionViewModel);
  // До першого показу на екрані, щоб підсумок минулого відкриття не блимнув.
  useLayoutEffect((): void => vm.clearResult(), [vm]);

  if (!view.household) {
    return null;
  }
  return (
    <section className={styles.section}>
      <h2 className={styles.title}>{view.title}</h2>
      <p className={styles.text}>{view.household.name}</p>
      <p className={styles.muted}>{view.inviteCodeLabel}</p>
      <p className={styles.code}>{view.household.inviteCode}</p>
      <p className={styles.muted}>{view.hint}</p>
      <Button onClick={(): void => void vm.share()}>{view.shareLabel}</Button>
      {/* Завжди в DOM: VoiceOver озвучує зміну тексту, а не щойно доданий елемент. */}
      <output>{view.notice}</output>
      {view.error && (
        <p className={styles.error} role="alert">
          {view.error}
        </p>
      )}
    </section>
  );
}
