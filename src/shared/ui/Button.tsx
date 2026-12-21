import type { ComponentProps } from "react";
import styles from "./Button.module.css";
import { Spinner } from "./Spinner.tsx";

interface ButtonProps extends ComponentProps<"button"> {
  variant?: "primary" | "secondary" | "danger";
  /** Дія триває: кнопка заблокована, замість підпису — спінер. */
  loading?: boolean;
}

/**
 * Кнопка із зоною дотику не менше 44×44 px. `primary` — основна дія, `secondary` — додаткова,
 * `danger` — другорядна руйнівна (червоний підпис і рамка без заливки).
 * Під час `loading` прозорий підпис лишається: він тримає ширину й назву для читача екрана.
 * `type` за замовчуванням `button`, щоб кнопка всередині форми випадково її не відправляла.
 */
export function Button({
  variant = "primary",
  type = "button",
  loading = false,
  disabled = false,
  className,
  children,
  ...rest
}: ButtonProps): React.JSX.Element {
  const classes = [styles.button, styles[variant], className].filter(Boolean).join(" ");
  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading}
      {...rest}
    >
      {loading ? (
        <>
          <span className={styles.loadingLabel}>{children}</span>
          <Spinner className={styles.spinner} />
        </>
      ) : (
        children
      )}
    </button>
  );
}
