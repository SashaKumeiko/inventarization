/**
 * Дата без часу у форматі `YYYY-MM-DD` за локальним часовим поясом пристрою.
 * `Date.prototype.toISOString()` тут не підходить: він рахує дату в UTC,
 * і біля півночі в Україні повертав би вчорашню дату.
 */
export function toIsoDate(date: Date): string {
  if (Number.isNaN(date.getTime())) {
    throw new RangeError("toIsoDate: invalid Date");
  }
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
