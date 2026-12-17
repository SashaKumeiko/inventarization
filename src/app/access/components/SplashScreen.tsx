import styles from "./SplashScreen.module.css";

interface SplashScreenProps {
  title: string;
  error?: string;
}

/** Заставка, поки Firebase відновлює збережену сесію (зазвичай мить, навіть офлайн). */
export function SplashScreen({ title, error }: SplashScreenProps) {
  return (
    <main className={styles.splash} aria-busy={!error}>
      <p className={styles.title}>{title}</p>
      {error && <p role="alert">{error}</p>}
    </main>
  );
}
