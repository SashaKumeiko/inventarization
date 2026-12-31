import type { CatalogSection } from "../entities/section.ts";

/** Що показати за розділом з адреси екрана. */
export interface PickedSection<S extends CatalogSection> {
  /** Видимий розділ з адреси. */
  section: S | undefined;
  /** Id першого видимого розділу, якщо замість адреси треба відкрити його; інакше `null`. */
  redirectId: string | null;
  /** Немає ні розділу, ні переходу: каталог ще завантажується або видимих розділів немає зовсім. */
  placeholder: "loading" | "noSections" | null;
}
