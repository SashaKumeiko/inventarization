/**
 * Поля Firebase `User`, які читає модуль. Firebase `User` задовольняє цей тип, тож api передає
 * його як є, а маппер копіює поля в сутність `AuthUser`. Схеми немає: дані типізує SDK, а не
 * документ з Firestore.
 */
export interface AuthUserDto {
  readonly uid: string;
  readonly email: string | null;
  readonly displayName: string | null;
}
