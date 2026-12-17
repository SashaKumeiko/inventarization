import { Settings } from "lucide-react";
import { useId, useRef } from "react";
import { Button } from "../../../shared/ui/Button.tsx";
import type { ChemicalsListView } from "../viewmodels/ChemicalsListViewModel.ts";
import { SettingsOption } from "./SettingsOption.tsx";
import styles from "./TableSettings.module.css";

interface TableSettingsProps extends Pick<ChemicalsListView, "texts" | "settings"> {
  onChange: (changes: Partial<ChemicalsListView["settings"]>) => void;
}

/**
 * Шестерня й панель знизу: стовпці й сортування таблиці. Рідний `<dialog>` сам тримає фокус
 * усередині, повертає його на кнопку й закривається клавішею Escape; `closedby` — ще й дотиком
 * поза панеллю там, де браузер це вміє.
 */
export function TableSettings({
  texts,
  settings,
  onChange,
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
            <SettingsOption type="checkbox" label={texts.nameLabel} checked disabled />
            <SettingsOption type="checkbox" label={texts.statusLabel} checked disabled />
            <SettingsOption
              type="checkbox"
              label={texts.categoryLabel}
              checked={settings.showCategory}
              onChange={(): void => onChange({ showCategory: !settings.showCategory })}
            />
          </fieldset>
          <fieldset className={styles.group}>
            <legend>{texts.settingsSort}</legend>
            <SettingsOption
              type="radio"
              name="sortBy"
              label={texts.sortByStatus}
              checked={settings.sortBy === "status"}
              onChange={(): void => onChange({ sortBy: "status" })}
            />
            <SettingsOption
              type="radio"
              name="sortBy"
              label={texts.sortByCategory}
              checked={settings.sortBy === "category"}
              disabled={!settings.showCategory}
              onChange={(): void => onChange({ sortBy: "category" })}
            />
          </fieldset>
          <Button type="submit">{texts.settingsDone}</Button>
        </form>
      </dialog>
    </>
  );
}
