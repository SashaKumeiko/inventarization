import { deleteApp, initializeApp } from "firebase/app";
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  signOut,
} from "firebase/auth";
import { connectFirestoreEmulator, doc, getDoc, getFirestore } from "firebase/firestore";
import { afterAll, describe, expect, it } from "vitest";
import { HouseholdApi } from "../HouseholdApi.ts";
import { createInviteCode } from "../../utils/inviteCode.ts";

declare const process: { env: Record<string, string | undefined> };

const app = initializeApp(
  { apiKey: "demo-api-key", projectId: process.env.GCLOUD_PROJECT },
  "household-api",
);
const auth = getAuth(app);
connectAuthEmulator(auth, `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}`);
const db = getFirestore(app);
const [firestoreHost, firestorePort] = (process.env.FIRESTORE_EMULATOR_HOST ?? "").split(":");
connectFirestoreEmulator(db, firestoreHost ?? "127.0.0.1", Number(firestorePort ?? 8080));

afterAll(async (): Promise<void> => {
  await signOut(auth);
  await deleteApp(app);
});

describe("HouseholdApi на емуляторах", (): void => {
  it("створює три документи атомарно й віддає сирі документи з підписок", async (): Promise<void> => {
    const email = `${crypto.randomUUID()}@example.com`;
    const { user } = await createUserWithEmailAndPassword(auth, email, "secret123");
    await user.getIdToken();
    const api = new HouseholdApi(db);
    const inviteCode = createInviteCode();
    let resolveProfile: ((raw: unknown) => void) | undefined;
    let rejectProfile: ((error: unknown) => void) | undefined;
    const profileReady = new Promise<unknown>((resolve, reject): void => {
      resolveProfile = resolve;
      rejectProfile = reject;
    });
    const profileUnsubscribe = api.subscribeProfile(
      user.uid,
      (snapshot): void => {
        // Лише підтверджений сервером профіль: до того правила ще не бачать членства.
        if (snapshot.raw && !snapshot.hasPendingWrites) {
          resolveProfile?.(snapshot.raw);
        }
      },
      (error): void => rejectProfile?.(error),
    );
    const householdReady = profileReady.then((profile): Promise<unknown> => {
      if (
        typeof profile !== "object" ||
        profile === null ||
        !("householdId" in profile) ||
        typeof profile.householdId !== "string"
      ) {
        throw new Error("Профіль не має householdId.");
      }

      let resolveHousehold: ((raw: unknown) => void) | undefined;
      let rejectHousehold: ((error: unknown) => void) | undefined;
      const householdResult = new Promise<unknown>((resolve, reject): void => {
        resolveHousehold = resolve;
        rejectHousehold = reject;
      });
      const unsubscribe = api.subscribeHousehold(
        profile.householdId,
        (snapshot): void => {
          if (snapshot.raw) {
            resolveHousehold?.(snapshot.raw);
          }
        },
        (error): void => rejectHousehold?.(error),
      );
      return householdResult.finally(unsubscribe);
    });

    try {
      await api.createHouseholdBatch(user.uid, "Оля", "Наш дім", inviteCode);
      const [profile, household] = await Promise.all([profileReady, householdReady]);

      expect(profile).toMatchObject({ displayName: "Оля", householdId: expect.any(String) });
      expect(household).toMatchObject({
        name: "Наш дім",
        ownerId: user.uid,
        memberIds: [user.uid],
        inviteCode,
      });
    } finally {
      profileUnsubscribe();
    }
  });

  it("читає точне запрошення і приєднує нового користувача атомарним batch-записом", async (): Promise<void> => {
    const api = new HouseholdApi(db);
    const owner = await createUserWithEmailAndPassword(
      auth,
      `${crypto.randomUUID()}@example.com`,
      "secret123",
    );
    await owner.user.getIdToken();
    const inviteCode = createInviteCode();
    await api.createHouseholdBatch(owner.user.uid, "Оля", "Наш дім", inviteCode);
    const invite = await api.getInvite(inviteCode);
    if (
      typeof invite !== "object" ||
      invite === null ||
      !("householdId" in invite) ||
      typeof invite.householdId !== "string"
    ) {
      throw new Error("Запрошення не містить householdId.");
    }

    await signOut(auth);
    const joiner = await createUserWithEmailAndPassword(
      auth,
      `${crypto.randomUUID()}@example.com`,
      "secret123",
    );
    await joiner.user.getIdToken();

    try {
      await expect(api.getInvite(inviteCode)).resolves.toMatchObject({
        householdId: invite.householdId,
      });
      await api.joinHouseholdBatch(joiner.user.uid, "Тарас", invite.householdId, inviteCode);

      const [profile, household, stampedInvite] = await Promise.all([
        getDoc(doc(db, "users", joiner.user.uid)),
        getDoc(doc(db, "households", invite.householdId)),
        api.getInvite(inviteCode),
      ]);
      expect(stampedInvite).toMatchObject({
        householdId: invite.householdId,
        updatedBy: joiner.user.uid,
      });
      expect(profile.data()).toMatchObject({
        displayName: "Тарас",
        householdId: invite.householdId,
      });
      expect(household.data()?.memberIds).toEqual([owner.user.uid, joiner.user.uid]);
    } finally {
      await signOut(auth);
    }
  });
});
