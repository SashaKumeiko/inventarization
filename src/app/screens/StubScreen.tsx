import styles from "./StubScreen.module.css";

interface StubScreenProps {
  title: string;
  documentTitle: string;
  text: string;
}

/** Тимчасовий екран-заглушка, поки розділ не реалізовано. */
export function StubScreen({ title, documentTitle, text }: StubScreenProps) {
  return (
    <section className={styles.screen}>
      <title>{documentTitle}</title>
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.text}>{text}</p>
    </section>
  );
}
