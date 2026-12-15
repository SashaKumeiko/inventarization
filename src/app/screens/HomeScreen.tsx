import { uk } from "../../shared/i18n/uk.ts";
import { StubScreen } from "./StubScreen.tsx";

export function HomeScreen() {
  return (
    <StubScreen title={uk.home.title} documentTitle={uk.home.documentTitle} text={uk.home.stub} />
  );
}
