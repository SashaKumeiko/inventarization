import { Copy, Share2 } from "lucide-react";
import { useLayoutEffect } from "react";
import { Button } from "../../../shared/ui/Button.tsx";
import { useViewModel } from "../../../shared/viewmodel/useViewModel.ts";
import { HouseholdSettingsViewModel } from "../viewmodels/HouseholdSettingsViewModel.ts";
import styles from "./HouseholdSettingsScreen.module.css";

/**
 * Розділ «Домогосподарство» сторінки «Налаштування»: назва домогосподарства й компактна картка
 * коду запрошення з іконками «Копіювати» і «Поділитися».
 */
export function HouseholdSettingsScreen(): React.JSX.Element {
  const [view, vm] = useViewModel(HouseholdSettingsViewModel);
  // До першого показу на екрані, щоб підсумок минулого відкриття не блимнув.
  useLayoutEffect((): void => vm.clearResult(), [vm]);

  return (
    <section className={styles.screen}>
      <title>{view.documentTitle}</title>
      <h1 className={styles.title}>{view.title}</h1>
      {view.household && (
        <>
          <p className={styles.name}>{view.household.name}</p>
          <div className={styles.card}>
            <div className={styles.codeBlock}>
              <span className={styles.label}>{view.inviteCodeLabel}</span>
              {/* Групи — лише відступом CSS: виділений код копіюється без пробілу. */}
              <span className={styles.code}>
                {view.household.inviteCodeGroups.map((group, index): React.JSX.Element => (
                  <span key={index}>{group}</span>
                ))}
              </span>
            </div>
            <Button
              variant="secondary"
              className={styles.iconButton}
              aria-label={view.copyLabel}
              onClick={(): void => void vm.copy()}
            >
              <Copy aria-hidden="true" />
            </Button>
            <Button
              variant="secondary"
              className={styles.iconButton}
              aria-label={view.shareLabel}
              onClick={(): void => void vm.share()}
            >
              <Share2 aria-hidden="true" />
            </Button>
          </div>
          <p className={styles.hint}>{view.hint}</p>
          {/* Завжди в DOM: VoiceOver озвучує зміну тексту, а не щойно доданий елемент. */}
          <output>{view.notice}</output>
          {view.error && (
            <p className={styles.error} role="alert">
              {view.error}
            </p>
          )}
        </>
      )}
    </section>
  );
}
