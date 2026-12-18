import { createStore, type StoreApi } from "zustand/vanilla";
import type { Public } from "../../../shared/types/public.ts";
import type { RawItems } from "../../../shared/types/rawItems.ts";
import type { Status } from "../../../shared/types/status.ts";
import type { ChemicalsApi } from "../api/ChemicalsApi.ts";
import type { ChemicalItem } from "../entities/chemicalItem.ts";
import type { ChemicalMapper } from "../mappers/ChemicalMapper.ts";
import type { ChemicalCategory } from "../types/categories.ts";

/** Скільки чекати першої відповіді, перш ніж замість лоадера показати помилку. */
const SERVER_ANSWER_TIMEOUT_MS = 10_000;

export interface ChemicalsState {
  items: readonly ChemicalItem[];
  /** Позиції ще не відомі. Разом із `loadFailed` — сервер не відповів вчасно. */
  loading: boolean;
  /** Офлайн-кеш порожній: чи є позиції, знає лише сервер. */
  awaitingServer: boolean;
  loadFailed: boolean;
  /** Назва останньої позиції, яку сервер відмовився зберегти. */
  rejectedName: string | null;
  /** Позиція, статус якої сервер відмовився змінити. */
  rejectedStatusId: string | null;
}

/** Чиї позиції показуємо і хто їх змінює. */
interface Member {
  householdId: string;
  uid: string;
}

const initialState: ChemicalsState = {
  items: [],
  loading: true,
  awaitingServer: false,
  loadFailed: false,
  rejectedName: null,
  rejectedStatusId: null,
};

/** Позиції хімії поточного домогосподарства. */
export class ChemicalsStore {
  readonly #store = createStore<ChemicalsState>()((): ChemicalsState => initialState);
  readonly state: Pick<StoreApi<ChemicalsState>, "getState" | "subscribe"> = this.#store;
  #member: Member | null = null;
  #unsubscribe: (() => void) | null = null;
  #answerTimer: ReturnType<typeof setTimeout> | undefined;
  /** Номер запуску: `reset` його змінює, тож очікування зі старого запуску нічого не робить. */
  #run = 0;
  private readonly api: Public<ChemicalsApi>;
  private readonly mapper: ChemicalMapper;

  constructor(api: Public<ChemicalsApi>, mapper: ChemicalMapper) {
    this.api = api;
    this.mapper = mapper;
  }

  readonly start = (member: Member): void => {
    this.reset();
    this.#member = member;
    this.#answerTimer = setTimeout((): void => {
      if (this.#store.getState().loading) {
        this.#store.setState({ loadFailed: true });
      }
    }, SERVER_ANSWER_TIMEOUT_MS);
    this.subscribe(member.householdId, (): void => void this.resubscribe(member.householdId));
  };

  /** Повторна спроба після помилки завантаження. */
  readonly retry = (): void => {
    if (this.#member) {
      this.start(this.#member);
    }
  };

  /** Нова позиція — зі статусом «є» (Q-22). Відповіді сервера не чекаємо: її видно одразу. */
  readonly add = (name: string, category: ChemicalCategory): void => {
    const member = this.#member;
    if (!member) {
      return;
    }
    this.#store.setState({ rejectedName: null });
    const item = this.mapper.toDto({ name, category, status: "ok", updatedBy: member.uid });
    this.api.add(member.householdId, item).catch((error: unknown): void => {
      console.error(error);
      if (this.#member === member) {
        this.#store.setState({ rejectedName: name });
      }
    });
  };

  /**
   * Відповіді сервера не чекаємо: новий статус приходить у підписку з локального кешу. Повідомлення
   * про відмову прибирає лише нова спроба з тією ж позицією: дотики до інших його не ховають.
   */
  readonly setStatus = (id: string, status: Status): void => {
    const member = this.#member;
    if (!member) {
      return;
    }
    if (this.#store.getState().rejectedStatusId === id) {
      this.#store.setState({ rejectedStatusId: null });
    }
    this.api.setStatus(member.householdId, id, status, member.uid).catch((error: unknown): void => {
      console.error(error);
      if (this.#member === member) {
        this.#store.setState({ rejectedStatusId: id });
      }
    });
  };

  readonly reset = (): void => {
    this.#unsubscribe?.();
    this.#unsubscribe = null;
    clearTimeout(this.#answerTimer);
    this.#run += 1;
    this.#member = null;
    this.#store.setState(initialState);
  };

  private subscribe(householdId: string, onError: () => void): void {
    this.#unsubscribe = this.api.subscribe(
      householdId,
      (snapshot): void => this.receive(snapshot),
      (error): void => {
        console.error(error);
        onError();
      },
    );
  }

  /**
   * Домогосподарство щойно створено — правила можуть ще не бачити його й відхилити підписку. Тому
   * після першої відмови чекаємо, доки сервер підтвердить записи; друга — вже помилка.
   */
  private async resubscribe(householdId: string): Promise<void> {
    const run = this.#run;
    // SDK відхиляє очікування, коли змінився користувач.
    await this.api.waitForPendingWrites().catch((error: unknown): void => console.error(error));
    if (run === this.#run) {
      this.subscribe(householdId, (): void => this.#store.setState({ loadFailed: true }));
    }
  }

  private receive({ documents, fromCache }: RawItems): void {
    // Порожній кеш — ще не «позицій немає»: це знає лише сервер.
    if (fromCache && documents.length === 0 && this.#store.getState().loading) {
      this.#store.setState({ awaitingServer: true });
      return;
    }
    const items = documents.flatMap(({ id, raw }): ChemicalItem[] => {
      const item = this.mapper.toEntity(id, raw);
      return item ? [item] : [];
    });
    this.#store.setState({ items, loading: false, awaitingServer: false, loadFailed: false });
  }
}
