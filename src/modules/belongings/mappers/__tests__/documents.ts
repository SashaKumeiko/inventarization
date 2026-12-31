import { Timestamp } from "firebase/firestore";

const updatedAt = Timestamp.fromDate(new Date("2026-12-17T00:00:00Z"));

/** Сирий документ речі, як його віддає підписка. */
export const belongingDocument = {
  name: "Кросівки",
  module: "clothes",
  category: "shoes",
  updatedAt,
  updatedBy: "u1",
};

/** Сирий документ запасу: він приходить у ту саму підписку на всі `items`. */
export const stockDocument = {
  name: "Мило",
  module: "chemicals",
  category: "bathroom",
  status: "low",
  inCart: false,
  updatedAt,
  updatedBy: "u1",
};
