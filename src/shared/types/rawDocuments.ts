/** Знімок підписки на колекцію: сирі документи й ознака, що сервер його ще не підтвердив. */
export interface RawDocuments {
  documents: readonly { id: string; raw: unknown }[];
  fromCache: boolean;
}
