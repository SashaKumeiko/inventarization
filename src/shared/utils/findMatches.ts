import type { SearchRow } from "../types/listSearch.ts";

/** Різні апострофи в назвах (`'`, `’`, `ʼ`) — один символ, тож пошук їх не розрізняє. */
const APOSTROPHES = /['’ʼ]/g;

function normalize(text: string): string {
  return text.toLocaleLowerCase("uk").replace(APOSTROPHES, "'");
}

/**
 * Id рядків, у назві яких є запит `query`, у порядку `rows` (REQ-UX-09): без урахування регістру
 * й виду апострофа, пробіли на краях запиту не враховуються. Порожній запит — без збігів.
 */
export function findMatches(rows: readonly SearchRow[], query: string): string[] {
  const needle = normalize(query.trim());
  if (needle === "") return [];
  return rows
    .filter(({ name }): boolean => normalize(name).includes(needle))
    .map(({ id }): string => id);
}
