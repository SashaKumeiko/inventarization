import * as Schema from "effect/Schema";
import { describe, expect, it } from "vitest";
import { decodeOrThrow } from "../decodeOrThrow.ts";

// Які поля пошкоджені, тестують схеми (shared/schemas/__tests__/); тут — текст помилки.
const schema = Schema.Struct({ name: Schema.String, memberIds: Schema.Array(Schema.String) });

describe("decodeOrThrow", (): void => {
  it("повертає декодований документ без невідомих полів", (): void => {
    expect(
      decodeOrThrow(schema, { name: "Дім", memberIds: ["a"], extra: 1 }, "households/h1"),
    ).toEqual({
      name: "Дім",
      memberIds: ["a"],
    });
  });

  it("кидає помилку з адресою документа, полем і причиною, якщо поля немає", (): void => {
    expect((): void => {
      decodeOrThrow(schema, { memberIds: [] }, "households/h1");
    }).toThrow(/households\/h1: поле «name» відсутнє або має невірний тип \(Missing key\)/);
  });

  it("кидає помилку, якщо документа немає", (): void => {
    expect((): void => {
      decodeOrThrow(schema, undefined, "users/alice");
    }).toThrow(/users\/alice: документ/);
  });
});
