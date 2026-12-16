import { uk } from "../../../shared/i18n/uk.ts";

export interface LoginViewModel {
  title: string;
  documentTitle: string;
  message: string;
}

/** Екран входу. Кнопку «Увійти через Google» і її стан додасть AUTH-02. */
export function useLoginViewModel(): LoginViewModel {
  return {
    title: uk.app.title,
    documentTitle: uk.auth.loginDocumentTitle,
    message: uk.auth.loginMessage,
  };
}
