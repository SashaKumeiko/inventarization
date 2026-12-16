import {
  type DocumentData,
  type FirestoreDataConverter,
  serverTimestamp,
  Timestamp,
  type WithFieldValue,
} from "firebase/firestore";
import type { Household } from "../models/household.ts";
import type { UserProfile } from "../models/userProfile.ts";

/**
 * Читає поля документа як `unknown` і перевіряє тип. Відсутнє чи пошкоджене поле — помилка з
 * адресою документа й назвою поля: значення за замовчуванням сховали б пошкоджені дані, а
 * для `memberIds` чи `householdId` ще й підмінили б, хто має доступ.
 */
function fieldReader(path: string, data: DocumentData) {
  const fail = (field: string): never => {
    throw new Error(`Пошкоджений документ ${path}: поле «${field}» відсутнє або має невірний тип.`);
  };
  return {
    string(field: string): string {
      const value: unknown = data[field];
      return typeof value === "string" ? value : fail(field);
    },
    stringArray(field: string): string[] {
      const value: unknown = data[field];
      return Array.isArray(value) && value.every((item) => typeof item === "string")
        ? value
        : fail(field);
    },
    date(field: string): Date {
      const value: unknown = data[field];
      return value instanceof Timestamp ? value.toDate() : fail(field);
    },
  };
}

export function parseHousehold(id: string, data: DocumentData): Household {
  const read = fieldReader(`households/${id}`, data);
  return {
    id,
    name: read.string("name"),
    ownerId: read.string("ownerId"),
    memberIds: read.stringArray("memberIds"),
    inviteCode: read.string("inviteCode"),
    createdAt: read.date("createdAt"),
    updatedAt: read.date("updatedAt"),
    updatedBy: read.string("updatedBy"),
  };
}

export function parseUserProfile(uid: string, data: DocumentData): UserProfile {
  const read = fieldReader(`users/${uid}`, data);
  return {
    uid,
    displayName: read.string("displayName"),
    householdId: read.string("householdId"),
  };
}

// Запис ще не підтверджений сервером має serverTimestamp() = null; "estimate" дає локальний час,
// тож документ з офлайн-кешу читається так само, як підтверджений.
const snapshotOptions = { serverTimestamps: "estimate" } as const;

/**
 * `toFirestore` обох конвертерів — для створення документа цілком (`set`, batch). Службові поля
 * конвертер ставить сам, а не бере з об'єкта: `createdAt`/`updatedAt` — `serverTimestamp()`
 * (правила вимагають `request.time`), `updatedBy` — єдиний, кому правила дозволяють створення
 * (власник домогосподарства, сам користувач). `id`/`uid` — адреса документа, у поля не пишуться.
 * Часткові оновлення (`updateDoc`) конвертер не проходять.
 */
export const householdConverter: FirestoreDataConverter<Household> = {
  toFirestore: (household: WithFieldValue<Household>): DocumentData => ({
    name: household.name,
    ownerId: household.ownerId,
    memberIds: household.memberIds,
    inviteCode: household.inviteCode,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: household.ownerId,
  }),
  fromFirestore: (snapshot) => parseHousehold(snapshot.id, snapshot.data(snapshotOptions)),
};

export const userProfileConverter: FirestoreDataConverter<UserProfile> = {
  toFirestore: (profile: WithFieldValue<UserProfile>): DocumentData => ({
    displayName: profile.displayName,
    householdId: profile.householdId,
    updatedAt: serverTimestamp(),
    updatedBy: profile.uid,
  }),
  fromFirestore: (snapshot) => parseUserProfile(snapshot.id, snapshot.data(snapshotOptions)),
};
