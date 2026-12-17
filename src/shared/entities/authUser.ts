/**
 * Користувач, що увійшов (AUTH-01). Доменний тип замість об'єкта Firebase `User`: його
 * створює `AuthMapper`, а `uid` потрібен й іншим модулям (профіль, домогосподарство, `updatedBy`).
 */
export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
}
