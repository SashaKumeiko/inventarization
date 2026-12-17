import * as Schema from "effect/Schema";
import * as SchemaGetter from "effect/SchemaGetter";
import { Timestamp } from "firebase/firestore";

/**
 * Момент часу: `Timestamp` у Firestore ↔ `Date` у сутностях (ADR-023). Єдине місце, де схеми
 * імпортують Firebase SDK: `instanceOf` перевіряє клас `Timestamp`, запис перетворює `Date` назад.
 */
export const TimestampToDate = Schema.instanceOf(Timestamp).pipe(
  Schema.decodeTo(Schema.Date, {
    decode: SchemaGetter.transform((timestamp: Timestamp): Date => timestamp.toDate()),
    encode: SchemaGetter.transform((date: Date): Timestamp => Timestamp.fromDate(date)),
  }),
);
