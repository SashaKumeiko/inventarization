import { uk } from "../../../shared/i18n/uk.ts";
import styles from "./TripScreen.module.css";

/**
 * Заглушка сторінки «Валіза» (NAV-02): лише заголовок і пояснення, без даних і логіки, тож
 * без viewmodel. Список речей і його viewmodel з'являться в TRIP-01, TRIP-02.
 */
export function TripScreen(): React.JSX.Element {
  return (
    <section className={styles.screen}>
      <title>{uk.trip.documentTitle}</title>
      <h1 className={styles.title}>{uk.trip.title}</h1>
      <p className={styles.text}>{uk.trip.placeholder}</p>
    </section>
  );
}
