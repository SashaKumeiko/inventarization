import { Timestamp } from "firebase/firestore";

/** Сирий документ речі, як його віддає підписка. */
export const belongingDocument = {
  name: "Кросівки",
  module: "clothes",
  category: "shoes",
  updatedAt: Timestamp.fromDate(new Date("2026-12-17T00:00:00Z")),
  updatedBy: "u1",
};
