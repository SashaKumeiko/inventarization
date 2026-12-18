import { Timestamp } from "firebase/firestore";

/** Сирий документ позиції, яку треба купити, як його віддає підписка. */
export const itemDocument = {
  name: "Порошок",
  module: "chemicals",
  category: "laundry",
  status: "low",
  inCart: false,
  updatedAt: Timestamp.fromDate(new Date("2026-12-17T00:00:00Z")),
  updatedBy: "u1",
};
