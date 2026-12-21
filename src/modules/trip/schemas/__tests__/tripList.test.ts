import { Timestamp } from "firebase/firestore";
import * as Schema from "effect/Schema";
import { describe, expect, it } from "vitest";
import { TripListSchema } from "../tripList.ts";

const updatedAt = new Date("2026-12-02T10:00:00Z");
const archivedAt = new Date("2026-12-10T08:00:00Z");
const doc = {
  name: "Море",
  archivedAt: null,
  updatedAt: Timestamp.fromDate(updatedAt),
  updatedBy: "alice",
};

const decode = Schema.decodeUnknownSync(TripListSchema);

describe("TripListSchema", (): void => {
  it("декодує активний список з Date і відкидає невідомі поля", (): void => {
    expect(decode({ ...doc, color: "blue" })).toEqual({
      name: "Море",
      archivedAt: null,
      updatedAt,
      updatedBy: "alice",
    });
  });

  it("архівний список — archivedAt як Date", (): void => {
    expect(decode({ ...doc, archivedAt: Timestamp.fromDate(archivedAt) })).toMatchObject({
      archivedAt,
    });
  });

  it.each(["name", "archivedAt", "updatedAt", "updatedBy"])(
    "не декодує документ без поля %s",
    (field): void => {
      const { [field]: _, ...rest } = doc as Record<string, unknown>;
      expect((): void => {
        decode(rest);
      }).toThrow(field);
    },
  );

  it.each([
    ["name", 42],
    ["archivedAt", "2026-12-10"],
    ["updatedAt", null],
    ["updatedBy", 1],
  ])("не декодує документ з пошкодженим полем %s (%j)", (field, value): void => {
    expect((): void => {
      decode({ ...doc, [field]: value });
    }).toThrow(field);
  });
});
