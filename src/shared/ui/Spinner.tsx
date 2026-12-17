import { LoaderCircle } from "lucide-react";
import styles from "./Spinner.module.css";

interface SpinnerProps {
  className?: string;
}

/** Індикатор тривалої дії. Лише прикраса: текст для читача екрана дає той, хто його показує. */
export function Spinner({ className }: SpinnerProps): React.JSX.Element {
  return (
    <LoaderCircle
      className={[styles.spinner, className].filter(Boolean).join(" ")}
      aria-hidden="true"
    />
  );
}
