/**
 * Домогосподарство (`households/{id}`, HOUSE-01). Учасник — той, чий uid є в `memberIds`:
 * на цьому тримається доступ до всіх даних домогосподарства (`firestore.rules`).
 * Моменти часу — `Date`: доменні типи не залежать від Firebase SDK, у Firestore це `Timestamp`
 * (перетворює схема `shared/schemas/household.ts`, ADR-023, ADR-027).
 */
export interface Household {
  id: string;
  name: string;
  ownerId: string;
  memberIds: string[];
  inviteCode: string;
  createdAt: Date;
  updatedAt: Date;
  updatedBy: string;
}
