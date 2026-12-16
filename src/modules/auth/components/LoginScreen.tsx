import screen from "../../../shared/ui/standaloneScreen.module.css";
import styles from "./LoginScreen.module.css";
import { useLoginViewModel } from "../viewmodels/useLoginViewModel.ts";

/** Екран входу (`/login`, рівень `public`). Після входу захист маршрутів сам веде далі. */
export function LoginScreen() {
  const { title, documentTitle, message } = useLoginViewModel();

  return (
    <main className={styles.screen}>
      <title>{documentTitle}</title>
      <h1 className={screen.title}>{title}</h1>
      <p className={screen.message}>{message}</p>
    </main>
  );
}
