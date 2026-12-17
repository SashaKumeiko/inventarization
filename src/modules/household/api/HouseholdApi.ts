import {
  arrayUnion,
  collection,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  writeBatch,
  type WithFieldValue,
  type Firestore,
} from "firebase/firestore";
import type { HouseholdDto } from "../../../shared/dto/household.ts";
import type { InviteDto } from "../../../shared/dto/invite.ts";
import type { UserProfileDto } from "../../../shared/dto/userProfile.ts";
import { snapshotOptions } from "../../../shared/firebase/snapshotOptions.ts";

/** Доступ до документів домогосподарства й профілю (ADR-021, ADR-027, ADR-028). */
export class HouseholdApi {
  private readonly db: Firestore;

  constructor(db: Firestore) {
    this.db = db;
  }

  subscribeProfile(
    uid: string,
    onChange: (raw: unknown) => void,
    onError: (error: unknown) => void,
  ): () => void {
    return onSnapshot(
      doc(this.db, "users", uid),
      (snapshot) => onChange(snapshot.exists() ? snapshot.data(snapshotOptions) : null),
      onError,
    );
  }

  subscribeHousehold(
    householdId: string,
    onChange: (raw: unknown) => void,
    onError: (error: unknown) => void,
  ): () => void {
    return onSnapshot(
      doc(this.db, "households", householdId),
      (snapshot) => onChange(snapshot.exists() ? snapshot.data(snapshotOptions) : null),
      onError,
    );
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
    const profile: WithFieldValue<UserProfileDto> = {
      displayName,
      householdId: householdRef.id,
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
    batch.set(doc(this.db, "users", uid), profile);

    await batch.commit();
  }

  async getInvite(code: string): Promise<unknown> {
    const snapshot = await getDoc(doc(this.db, "invites", code));
    return snapshot.exists() ? snapshot.data() : null;
  }

  async joinHouseholdBatch(uid: string, displayName: string, householdId: string): Promise<void> {
    const batch = writeBatch(this.db);
    const timestamp = serverTimestamp();

    batch.update(doc(this.db, "households", householdId), {
      memberIds: arrayUnion(uid),
      updatedAt: timestamp,
      updatedBy: uid,
    });
    const profile: WithFieldValue<UserProfileDto> = {
      displayName,
      householdId,
      updatedAt: timestamp,
      updatedBy: uid,
    };
    batch.set(doc(this.db, "users", uid), profile);

    await batch.commit();
  }
}
