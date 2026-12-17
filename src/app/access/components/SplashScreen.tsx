import styles from "./SplashScreen.module.css";

interface SplashScreenProps {
  title: string;
}

/** Заставка, поки Firebase відновлює збережену сесію й дані (зазвичай мить, навіть офлайн). */
export function SplashScreen({ title }: SplashScreenProps): React.JSX.Element {
  return (
    <main className={styles.splash} aria-busy>
      <p className={styles.title}>{title}</p>
    </main>
  );
}
