import type { ComponentProps } from "react";
import styles from "./Button.module.css";

interface ButtonProps extends ComponentProps<"button"> {
  variant?: "primary" | "secondary";
}

/**
 * Кнопка із зоною дотику не менше 44×44 px. `primary` — основна дія, `secondary` — додаткова.
 * `type` за замовчуванням `button`, щоб кнопка всередині форми випадково її не відправляла.
 */
export function Button({
  variant = "primary",
  type = "button",
  className,
  ...rest
}: ButtonProps): React.JSX.Element {
  const classes = [styles.button, styles[variant], className].filter(Boolean).join(" ");
  return <button type={type} className={classes} {...rest} />;
}
