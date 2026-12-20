import { Check } from "lucide-react";
import styles from "./FormFeedback.module.css";

interface FormFeedbackProps {
  error: string | null;
  success?: string | null;
}

/**
 * Рядок під повідомлення форми з постійною висотою: поява помилки чи підтвердження не зсуває
 * кнопки. Помилка важливіша за підтвердження.
 */
export function FormFeedback({ error, success = null }: FormFeedbackProps): React.JSX.Element {
  return (
    <div className={styles.feedback}>
      {error ? (
        <p className={styles.error} role="alert">
          <span className={styles.text}>{error}</span>
        </p>
      ) : (
        <output className={success ? styles.success : styles.empty}>
          {success && (
            <>
              <Check className={styles.icon} aria-hidden="true" />
              <span className={styles.text}>{success}</span>
            </>
          )}
        </output>
      )}
    </div>
  );
}
