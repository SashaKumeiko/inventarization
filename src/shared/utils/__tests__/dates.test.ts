import { describe, expect, it } from "vitest";
import { toIsoDate } from "../dates.ts";

describe("toIsoDate", (): void => {
  it("тести працюють у часовому поясі Києва (vite.config.ts, test.env.TZ)", (): void => {
    // Без цього решта перевірок на машині з UTC пройшла б і з датою в UTC.
    expect(new Date("2026-06-15T12:00:00Z").getTimezoneOffset()).toBe(-180);
    expect(new Date("2026-12-15T12:00:00Z").getTimezoneOffset()).toBe(-120);
  });

  it("форматує дату як YYYY-MM-DD з ведучими нулями", (): void => {
    expect(toIsoDate(new Date(2026, 2, 5, 12, 0))).toBe("2026-03-05");
    expect(toIsoDate(new Date(2026, 11, 15, 12, 0))).toBe("2026-12-15");
  });

  it("рахує дату біля півночі за локальним часом", (): void => {
    expect(toIsoDate(new Date(2026, 5, 10, 0, 0, 0, 0))).toBe("2026-06-10");
    expect(toIsoDate(new Date(2026, 5, 10, 23, 59, 59, 999))).toBe("2026-06-10");
  });

  it("не зсуває дату до UTC: 00:30 за Києвом — ще вчора за UTC", (): void => {
    // 2026-06-09T21:30Z = 2026-06-10 00:30 за Києвом (UTC+3, літній час)
    const date = new Date("2026-06-09T21:30:00Z");
    expect(date.toISOString().slice(0, 10)).toBe("2026-06-09");
    expect(toIsoDate(date)).toBe("2026-06-10");
  });

  it("враховує межу місяця", (): void => {
    expect(toIsoDate(new Date(2026, 0, 31, 23, 59, 59, 999))).toBe("2026-01-31");
    expect(toIsoDate(new Date(2026, 1, 1, 0, 0))).toBe("2026-02-01");
    // 2026-04-30T21:15Z = 2026-05-01 00:15 за Києвом
    expect(toIsoDate(new Date("2026-04-30T21:15:00Z"))).toBe("2026-05-01");
  });

  it("враховує межу року", (): void => {
    expect(toIsoDate(new Date(2026, 11, 31, 23, 59, 59, 999))).toBe("2026-12-31");
    expect(toIsoDate(new Date(2027, 0, 1, 0, 0))).toBe("2027-01-01");
    // 2026-12-31T22:30Z = 2027-01-01 00:30 за Києвом (UTC+2, зимовий час)
    expect(toIsoDate(new Date("2026-12-31T22:30:00Z"))).toBe("2027-01-01");
  });

  it("враховує 29 лютого високосного року", (): void => {
    expect(toIsoDate(new Date(2028, 1, 29, 12, 0))).toBe("2028-02-29");
  });

  it("кидає RangeError для невалідної дати", (): void => {
    expect((): string => toIsoDate(new Date(Number.NaN))).toThrow(RangeError);
  });
});
