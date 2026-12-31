import { Timestamp } from "firebase/firestore";

/** Сирий документ запасу, як його віддає підписка. */
export const itemDocument = {
  name: "Порошок",
  module: "chemicals",
  category: "laundry",
  status: "ok",
  inCart: false,
  updatedAt: Timestamp.fromDate(new Date("2026-12-17T00:00:00Z")),
  updatedBy: "u1",
};

/** Сирий документ речі з тієї самої колекції `items`: без статусу (ADR-032). */
export const belongingDocument = {
  name: "Куртка",
  module: "clothes",
  category: "outerwear",
  updatedAt: Timestamp.fromDate(new Date("2026-12-17T00:00:00Z")),
  updatedBy: "u1",
};
