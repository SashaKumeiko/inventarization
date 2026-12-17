import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import * as SchemaIssue from "effect/SchemaIssue";

const formatIssues = SchemaIssue.makeFormatterStandardSchemaV1();

/**
 * Декодує одиночний документ (домогосподарство, профіль) або кидає помилку з адресою документа
 * й назвою поля: значення за замовчуванням сховали б пошкоджені дані, а для `memberIds` чи
 * `householdId` ще й підмінили б, хто має доступ (ADR-025).
 */
export function decodeOrThrow<S extends Schema.ConstraintDecoder<unknown>>(
  schema: S,
  raw: unknown,
  path: string,
): S["Type"] {
  const result = Schema.decodeUnknownResult(schema)(raw);
  if (Result.isSuccess(result)) {
    return result.success;
  }
  const [issue] = formatIssues(result.failure.issue).issues;
  // Сегмент шляху Standard Schema — ключ або об'єкт `{ key }`.
  const segment = issue?.path?.[0];
  const field = typeof segment === "object" ? segment.key : segment;
  const where = field === undefined ? "документ відсутній" : `поле «${String(field)}» відсутнє`;
  throw new Error(
    `Пошкоджений документ ${path}: ${where} або має невірний тип (${issue?.message}).`,
  );
}
