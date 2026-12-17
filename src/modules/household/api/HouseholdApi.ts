import {
  arrayUnion,
  collection,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  writeBatch,
  type FieldValue,
  type WithFieldValue,
  type Firestore,
} from "firebase/firestore";
import type { HouseholdDto } from "../../../shared/dto/household.ts";
import type { InviteDto } from "../../../shared/dto/invite.ts";
import type { UserProfileDto } from "../../../shared/dto/userProfile.ts";
import { snapshotOptions } from "../../../shared/firebase/snapshotOptions.ts";
import type { RawDocument } from "../types/rawDocument.ts";

/** Доступ до документів домогосподарства й профілю (ADR-021, ADR-027, ADR-028). */
export class HouseholdApi {
  private readonly db: Firestore;

  constructor(db: Firestore) {
    this.db = db;
  }

  subscribeProfile(
    uid: string,
    onChange: (snapshot: RawDocument) => void,
    onError: (error: unknown) => void,
  ): () => void {
    return this.subscribeDoc(`users/${uid}`, onChange, onError);
  }

  subscribeHousehold(
    householdId: string,
    onChange: (snapshot: RawDocument) => void,
    onError: (error: unknown) => void,
  ): () => void {
    return this.subscribeDoc(`households/${householdId}`, onChange, onError);
  }

  async createHouseholdBatch(
    uid: string,
    displayName: string,
    name: string,
    inviteCode: string,
  ): Promise<void> {
    const householdRef = doc(collection(this.db, "households"));
    const batch = writeBatch(this.db);
    const timestamp = serverTimestamp();

    const household: WithFieldValue<HouseholdDto> = {
      name,
      ownerId: uid,
      memberIds: [uid],
      inviteCode,
      createdAt: timestamp,
      updatedAt: timestamp,
      updatedBy: uid,
    };
    const invite: WithFieldValue<InviteDto> = {
      householdId: householdRef.id,
      updatedAt: timestamp,
      updatedBy: uid,
    };
    batch.set(householdRef, household);
    batch.set(doc(this.db, "invites", inviteCode), invite);
    batch.set(
      doc(this.db, "users", uid),
      this.profile(uid, displayName, householdRef.id, timestamp),
    );

    await batch.commit();
  }

  async getInvite(code: string): Promise<unknown> {
    const snapshot = await getDoc(doc(this.db, "invites", code));
    return snapshot.exists() ? snapshot.data(snapshotOptions) : null;
  }

  /** Штамп на запрошенні `inviteCode` доводить правилам, що користувач знає код (ADR-029). */
  async joinHouseholdBatch(
    uid: string,
    displayName: string,
    householdId: string,
    inviteCode: string,
  ): Promise<void> {
    const batch = writeBatch(this.db);
    const timestamp = serverTimestamp();

    batch.update(doc(this.db, "households", householdId), {
      memberIds: arrayUnion(uid),
      updatedAt: timestamp,
      updatedBy: uid,
    });
    batch.update(doc(this.db, "invites", inviteCode), { updatedAt: timestamp, updatedBy: uid });
    batch.set(doc(this.db, "users", uid), this.profile(uid, displayName, householdId, timestamp));

    await batch.commit();
  }

  /**
   * Підписка на документ разом з метаданими: store відрізняє «кеш ще не знає» від «документа
   * немає» і непідтверджений локальний запис. `includeMetadataChanges` повідомляє й тоді, коли
   * змінилися лише метадані (сервер підтвердив кеш чи запис).
   */
  private subscribeDoc(
    path: string,
    onChange: (snapshot: RawDocument) => void,
    onError: (error: unknown) => void,
  ): () => void {
    return onSnapshot(
      doc(this.db, path),
      { includeMetadataChanges: true },
      (snapshot): void =>
        onChange({
          raw: snapshot.exists() ? snapshot.data(snapshotOptions) : null,
          fromCache: snapshot.metadata.fromCache,
          hasPendingWrites: snapshot.metadata.hasPendingWrites,
        }),
      onError,
    );
  }

  private profile(
    uid: string,
    displayName: string,
    householdId: string,
    timestamp: FieldValue,
  ): WithFieldValue<UserProfileDto> {
    return { displayName, householdId, updatedAt: timestamp, updatedBy: uid };
  }
}
