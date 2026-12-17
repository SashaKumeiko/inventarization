import { Timestamp } from "firebase/firestore";

/** Сирий документ позиції, як його віддає підписка. */
export const itemDocument = {
  name: "Порошок",
  module: "chemicals",
  category: "laundry",
  status: "ok",
  inCart: false,
  updatedAt: Timestamp.fromDate(new Date("2026-12-17T00:00:00Z")),
  updatedBy: "u1",
};
