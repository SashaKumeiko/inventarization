import { uk } from "../../shared/i18n/uk.ts";
import { StubScreen } from "./StubScreen.tsx";

export function SettingsScreen() {
  return (
    <StubScreen
      title={uk.settings.title}
      documentTitle={uk.settings.documentTitle}
      text={uk.settings.stub}
    />
  );
}
