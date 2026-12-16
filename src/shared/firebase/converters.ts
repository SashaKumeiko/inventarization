import {
  type DocumentData,
  type FirestoreDataConverter,
  serverTimestamp,
  Timestamp,
  type WithFieldValue,
} from "firebase/firestore";
import type { Household } from "../types/household.ts";
import { MODULE_IDS } from "../consts/item.ts";
import type { Item, NewItem } from "../types/item.ts";
import { STATUSES } from "../consts/status.ts";
import type { UserProfile } from "../types/userProfile.ts";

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
    oneOf<T extends string>(field: string, values: readonly T[]): T {
      const value: unknown = data[field];
      return values.find((allowed) => allowed === value) ?? fail(field);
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

// Пошкоджена позиція — null, а не помилка: api відкидає її, решта списку показується (ADR-025).
export function parseItem(id: string, data: DocumentData): Item | null {
  const read = fieldReader(`items/${id}`, data);
  try {
    return {
      id,
      name: read.string("name"),
      module: read.oneOf("module", MODULE_IDS),
      category: read.string("category"),
      status: read.oneOf("status", STATUSES),
      updatedAt: read.date("updatedAt"),
      updatedBy: read.string("updatedBy"),
    };
  } catch {
    return null;
  }
}

// Запис ще не підтверджений сервером має serverTimestamp() = null; "estimate" дає локальний час,
// тож документ з офлайн-кешу читається так само, як підтверджений.
export const snapshotOptions = { serverTimestamps: "estimate" } as const;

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

// Позиції без конвертера: читає parseItem (з snapshotOptions), а нову позицію пише ця функція.
// updatedBy — з об'єкта, бо створює позицію будь-який учасник.
export function itemToFirestore(item: NewItem): DocumentData {
  return {
    name: item.name,
    module: item.module,
    category: item.category,
    status: item.status,
    updatedAt: serverTimestamp(),
    updatedBy: item.updatedBy,
  };
}
