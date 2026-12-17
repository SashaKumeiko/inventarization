import type { Household } from "../../../shared/entities/household.ts";
import type { Invite } from "../../../shared/entities/invite.ts";
import type { UserProfile } from "../../../shared/entities/userProfile.ts";
import { HouseholdSchema } from "../../../shared/schemas/household.ts";
import { InviteSchema } from "../../../shared/schemas/invite.ts";
import { UserProfileSchema } from "../../../shared/schemas/userProfile.ts";
import { decodeOrThrow } from "../../../shared/utils/decodeOrThrow.ts";

/** Перевіряє Firestore-документи й прибирає службові поля перед передачею у viewmodels. */
export class HouseholdMapper {
  toProfile(uid: string, raw: unknown): UserProfile {
    const profile = decodeOrThrow(UserProfileSchema, raw, `users/${uid}`);
    return { uid, displayName: profile.displayName, householdId: profile.householdId };
  }

  toHousehold(id: string, raw: unknown): Household {
    return { id, ...decodeOrThrow(HouseholdSchema, raw, `households/${id}`) };
  }

  toInvite(code: string, raw: unknown): Invite {
    const invite = decodeOrThrow(InviteSchema, raw, `invites/${code}`);
    return { householdId: invite.householdId };
  }
}
