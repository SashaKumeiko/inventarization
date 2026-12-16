import type { ComponentType } from "react";
import { uk } from "../../../shared/i18n/uk.ts";
import { appModules } from "../../registry/appModules.ts";

// Реєстр статичний, тож секції збираються один раз під час завантаження модуля.
const sections = appModules.flatMap(({ id, settingsSection }) =>
  settingsSection ? [{ id, Component: settingsSection }] : [],
);

export interface SettingsViewModel {
  title: string;
  documentTitle: string;
  /** Текст, поки жоден модуль не оголосив секцію. */
  emptyText: string;
  /** Секції модулів у порядку реєстрації. */
  sections: readonly { id: string; Component: ComponentType }[];
}

export function useSettingsViewModel(): SettingsViewModel {
  return {
    title: uk.settings.title,
    documentTitle: uk.settings.documentTitle,
    emptyText: uk.settings.empty,
    sections,
  };
}
