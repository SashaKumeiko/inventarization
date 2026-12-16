/**
 * Профіль користувача (`users/{uid}`, HOUSE-01): коротке ім'я, яке користувач вводить сам
 * (Q-09), і домогосподарство, учасником якого він є.
 */
export interface UserProfile {
  uid: string;
  displayName: string;
  householdId: string;
}
