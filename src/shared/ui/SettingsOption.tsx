import type { ComponentProps } from "react";
import styles from "./SettingsOption.module.css";

interface SettingsOptionProps extends ComponentProps<"input"> {
  label: string;
}

/** Прапорець у панелі: увесь рядок — зона дотику. Стовпець, якого не сховати, — `checked disabled`. */
export function SettingsOption({ label, ...input }: SettingsOptionProps): React.JSX.Element {
  return (
    <label className={styles.option}>
      <input type="checkbox" className={styles.input} {...input} />
      {label}
    </label>
  );
}
