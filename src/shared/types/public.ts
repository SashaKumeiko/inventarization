/**
 * Публічні члени класу. Так типізується залежність, яку тест підміняє простим об'єктом (api у
 * store): тип класу з `private`-полями об'єкт не задовольнив би, а для класу без них
 * `typescript/no-unsafe-class-instance-assignment` вимагає справжній екземпляр (ADR-028).
 */
export type Public<T> = { [K in keyof T]: T[K] };
