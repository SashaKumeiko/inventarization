import { Settings } from "lucide-react";
import { useId, useRef } from "react";
import { Button } from "../../../shared/ui/Button.tsx";
import type { ChemicalsListView } from "../viewmodels/ChemicalsListViewModel.ts";
import { SettingsOption } from "./SettingsOption.tsx";
import styles from "./TableSettings.module.css";

interface TableSettingsProps extends Pick<ChemicalsListView, "texts" | "settings"> {
  onToggleCategory: () => void;
}

/**
 * Шестерня й панель знизу: стовпці таблиці. Рідний `<dialog>` сам тримає фокус
 * усередині, повертає його на кнопку й закривається клавішею Escape; `closedby` — ще й дотиком
 * поза панеллю там, де браузер це вміє.
 */
export function TableSettings({
  texts,
  settings,
  onToggleCategory,
}: TableSettingsProps): React.JSX.Element {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  return (
    <>
      <Button
        variant="secondary"
        className={styles.open}
        aria-label={texts.settingsOpen}
        aria-haspopup="dialog"
        onClick={(): void => dialogRef.current?.showModal()}
      >
        <Settings aria-hidden="true" />
      </Button>
      <dialog ref={dialogRef} className={styles.panel} aria-labelledby={titleId} closedby="any">
        <form method="dialog" className={styles.form}>
          <h2 id={titleId} className={styles.title}>
            {texts.settingsTitle}
          </h2>
          <fieldset className={styles.group}>
            <legend>{texts.settingsColumns}</legend>
            <SettingsOption label={texts.nameLabel} checked disabled />
            <SettingsOption label={texts.statusLabel} checked disabled />
            <SettingsOption
              label={texts.categoryLabel}
              checked={settings.showCategory}
              onChange={onToggleCategory}
            />
          </fieldset>
          <Button type="submit">{texts.settingsDone}</Button>
        </form>
      </dialog>
    </>
  );
}
