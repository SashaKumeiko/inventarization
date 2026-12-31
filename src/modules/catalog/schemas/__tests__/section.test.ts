import { Timestamp } from "firebase/firestore";
import * as Schema from "effect/Schema";
import { describe, expect, it } from "vitest";
import { SectionSchema } from "../section.ts";

const updatedAt = new Date("2026-12-31T10:00:00Z");
const stamp = { updatedAt: Timestamp.fromDate(updatedAt), updatedBy: "alice" };
const fields = {
  page: "stocks",
  name: "Дача",
  icon: "sprout",
  order: 1.5,
  hidden: false,
} as const;

const decode = Schema.decodeUnknownSync(SectionSchema);

describe("SectionSchema", (): void => {
  it("декодує повний документ з Date і відкидає невідомі поля", (): void => {
    expect(decode({ ...fields, ...stamp, color: "blue" })).toEqual({
      ...fields,
      updatedAt,
      updatedBy: "alice",
    });
  });

  it("зміна одного поля вбудованого розділу: решти полів немає і в результаті", (): void => {
    expect(decode({ hidden: true, ...stamp })).toEqual({
      hidden: true,
      updatedAt,
      updatedBy: "alice",
    });
  });

  it.each(["updatedAt", "updatedBy"])("не декодує документ без поля %s", (field): void => {
    const { [field]: _, ...rest }: Record<string, unknown> = { ...fields, ...stamp };
    expect((): void => {
      decode(rest);
    }).toThrow(field);
  });

  it.each([
    ["page", "trip"],
    ["name", 42],
    ["name", undefined],
    ["icon", null],
    ["order", "1"],
    ["order", Number.NaN],
    ["hidden", "true"],
    ["updatedAt", "2026-12-31"],
    ["updatedBy", 1],
  ])("не декодує документ з пошкодженим чи невідомим полем %s (%j)", (field, value): void => {
    expect((): void => {
      decode({ ...fields, ...stamp, [field]: value });
    }).toThrow(field);
  });
});
