import { Timestamp } from "firebase/firestore";
import * as Schema from "effect/Schema";
import { describe, expect, it } from "vitest";
import { CategorySchema } from "../category.ts";

const updatedAt = new Date("2026-12-31T10:00:00Z");
const stamp = { updatedAt: Timestamp.fromDate(updatedAt), updatedBy: "alice" };
const fields = {
  sectionId: "chemicals",
  name: "Басейн",
  tone: "cyan",
  order: 2.25,
  hidden: false,
} as const;

const decode = Schema.decodeUnknownSync(CategorySchema);

describe("CategorySchema", (): void => {
  it("декодує повний документ з Date і відкидає невідомі поля", (): void => {
    expect(decode({ ...fields, ...stamp, icon: "waves" })).toEqual({
      ...fields,
      updatedAt,
      updatedBy: "alice",
    });
  });

  it("зміна одного поля вбудованої категорії: решти полів немає і в результаті", (): void => {
    expect(decode({ sectionId: "chemicals", name: "Прання", ...stamp })).toEqual({
      sectionId: "chemicals",
      name: "Прання",
      updatedAt,
      updatedBy: "alice",
    });
  });

  it("невідомий колір лишає як є: звужує маппер", (): void => {
    expect(decode({ ...fields, ...stamp, tone: "red" }).tone).toBe("red");
  });

  it.each(["sectionId", "updatedAt", "updatedBy"])(
    "не декодує документ без поля %s",
    (field): void => {
      const { [field]: _, ...rest }: Record<string, unknown> = { ...fields, ...stamp };
      expect((): void => {
        decode(rest);
      }).toThrow(field);
    },
  );

  it.each([
    ["sectionId", 1],
    ["name", null],
    ["tone", 1],
    ["order", Number.POSITIVE_INFINITY],
    ["hidden", 0],
    ["updatedAt", null],
    ["updatedBy", 1],
  ])("не декодує документ з пошкодженим чи невідомим полем %s (%j)", (field, value): void => {
    expect((): void => {
      decode({ ...fields, ...stamp, [field]: value });
    }).toThrow(field);
  });
});
