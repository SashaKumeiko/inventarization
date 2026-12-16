import styles from "./SplashScreen.module.css";

interface SplashScreenProps {
  title: string;
}

/** Заставка, поки Firebase відновлює збережену сесію (зазвичай мить, навіть офлайн). */
export function SplashScreen({ title }: SplashScreenProps) {
  return (
    <main className={styles.splash} aria-busy="true">
      <p className={styles.title}>{title}</p>
    </main>
  );
}
