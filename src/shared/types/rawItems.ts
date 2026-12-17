/** Знімок підписки на позиції: сирі документи й ознака, що сервер його ще не підтвердив. */
export interface RawItems {
  documents: readonly { id: string; raw: unknown }[];
  fromCache: boolean;
}
