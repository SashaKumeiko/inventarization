import type { ComponentProps } from "react";
import styles from "./SettingsOption.module.css";

interface SettingsOptionProps extends ComponentProps<"input"> {
  type: "checkbox" | "radio";
  label: string;
}

/** Пункт панелі: увесь рядок — зона дотику. */
export function SettingsOption({ label, ...input }: SettingsOptionProps): React.JSX.Element {
  return (
    <label className={styles.option}>
      <input className={styles.input} {...input} />
      {label}
    </label>
  );
}
