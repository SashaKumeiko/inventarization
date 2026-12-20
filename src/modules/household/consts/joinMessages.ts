import { uk } from "../../../shared/i18n/uk.ts";
import type { JoinMessage } from "../types/joinMessage.ts";
import type { JoinStatus } from "../types/joinStatus.ts";

export const JOIN_MESSAGES: Record<JoinStatus, JoinMessage | null> = {
  input: null,
  checking: null,
  success: { text: uk.household.joinSuccess, isError: false },
  notFound: { text: uk.household.inviteNotFound, isError: true },
  offline: { text: uk.household.noConnection, isError: true },
  failed: { text: uk.household.joinFailed, isError: true },
};
