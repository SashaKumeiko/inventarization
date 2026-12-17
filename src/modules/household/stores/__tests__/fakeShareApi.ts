import { vi, type Mock } from "vitest";
import type { ShareApi } from "../../api/ShareApi.ts";
import { InviteShareStore } from "../InviteShareStore.ts";

/** Справжній store над підміненими Web Share API і буфером обміну. */
export function createTestInviteShareStore(canShare: boolean): {
  store: InviteShareStore;
  share: Mock<ShareApi["share"]>;
  copyText: Mock<ShareApi["copyText"]>;
} {
  const share = vi.fn<ShareApi["share"]>().mockResolvedValue(undefined);
  const copyText = vi.fn<ShareApi["copyText"]>().mockResolvedValue(undefined);
  const store = new InviteShareStore({ canShare: (): boolean => canShare, share, copyText });
  return { store, share, copyText };
}
