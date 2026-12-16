import { type ComponentType, useState } from "react";
import { useNavigate } from "react-router";
import { useAuthStore } from "../../../modules/auth/index.ts";
import { uk } from "../../../shared/i18n/uk.ts";
import { LOGIN_PATH } from "../../paths.ts";
import { appModules } from "../../registry/appModules.ts";
import { resetModules } from "../../registry/lifecycle.ts";

// Реєстр статичний, тож секції збираються один раз під час завантаження модуля.
const sections = appModules.flatMap(({ id, settingsSection }) =>
  settingsSection ? [{ id, Component: settingsSection }] : [],
);

export interface SignOutView {
  label: string;
  question: string;
  confirmLabel: string;
  cancelLabel: string;
  /** Вихід триває: кнопка підтвердження неактивна. */
  pending: boolean;
  /** Текст помилки, якщо останній вихід не вдався. */
  error: string | null;
  onSignOut: () => void;
}

export interface SettingsViewModel {
  title: string;
  documentTitle: string;
  /** Текст, поки жоден модуль не оголосив секцію. */
  emptyText: string;
  /** Секції модулів у порядку реєстрації. */
  sections: readonly { id: string; Component: ComponentType }[];
  signOutView: SignOutView;
}

export function useSettingsViewModel(): SettingsViewModel {
  const signOut = useAuthStore((state) => state.signOut);
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  return {
    title: uk.settings.title,
    documentTitle: uk.settings.documentTitle,
    emptyText: uk.settings.empty,
    sections,
    signOutView: {
      label: uk.settings.signOut,
      question: uk.settings.signOutQuestion,
      confirmLabel: uk.settings.signOutConfirm,
      cancelLabel: uk.settings.signOutCancel,
      pending,
      error: failed ? uk.settings.signOutFailed : null,
      onSignOut: () => {
        setPending(true);
        setFailed(false);
        // Спершу скидаємо модулі: після signOut їхні підписки отримали б `permission-denied`.
        resetModules(appModules);
        void signOut().then(
          // Без `from`: після наступного входу відкриється стартова сторінка, а не «Налаштування».
          () => navigate(LOGIN_PATH, { replace: true }),
          () => {
            setPending(false);
            setFailed(true);
          },
        );
      },
    },
  };
}
