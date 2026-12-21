import { vi } from "vitest";
import type { Public } from "../../../../shared/types/public.ts";
import type { AuthApi } from "../../api/AuthApi.ts";
import { AuthMapper } from "../../mappers/AuthMapper.ts";
import { AuthStore } from "../AuthStore.ts";

/** Як FirebaseError: Error з полем `code` (`auth/…`). */
export function firebaseError(code: string): Error {
  return Object.assign(new Error(code), { code });
}

/** Підмінений api: тест задає відповіді й перевіряє виклики. */
export type FakeAuthApi = { [K in keyof Public<AuthApi>]: ReturnType<typeof vi.fn<AuthApi[K]>> };

export interface TestAuthStore {
  store: AuthStore;
  api: FakeAuthApi;
}

/**
 * Справжній store над підміненим api і справжнім маппером (ADR-027, ADR-028). Спільний для тестів
 * store і viewmodels: viewmodel не імпортує api і маппери навіть у тестах.
 */
export function createTestAuthStore(): TestAuthStore {
  const api: FakeAuthApi = {
    subscribe: vi.fn<AuthApi["subscribe"]>((): (() => void) => (): void => {}),
    signInWithGoogle: vi.fn<AuthApi["signInWithGoogle"]>(),
    completeRedirect: vi.fn<AuthApi["completeRedirect"]>((): Promise<void> => Promise.resolve()),
    verifySession: vi.fn<AuthApi["verifySession"]>((): Promise<void> => Promise.resolve()),
    signOut: vi.fn<AuthApi["signOut"]>((): Promise<void> => Promise.resolve()),
  };
  return { store: new AuthStore(api, new AuthMapper()), api };
}
