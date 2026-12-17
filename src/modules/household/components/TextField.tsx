import type { ComponentProps } from "react";
import styles from "./HouseholdForm.module.css";

interface TextFieldProps extends Omit<ComponentProps<"input">, "onChange"> {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

/** Обов'язкове текстове поле форм домогосподарства з підписом над ним. */
export function TextField({ label, onChange, ...input }: TextFieldProps): React.JSX.Element {
  return (
    <label className={styles.field}>
      {label}
      <input
        className={styles.input}
        required
        {...input}
        onChange={(event): void => onChange(event.currentTarget.value)}
      />
    </label>
  );
}
