/**
 * Id документа позиції списку: `${listId}_${itemId}` (REQ-DATA-10). Автоматичні id Firestore не
 * містять `_`, тож за префіксом `${listId}_` знаходяться всі записи списку, навіть пошкоджені.
 */
export function tripEntryId(listId: string, itemId: string): string {
  return `${listId}_${itemId}`;
}

/** Чи належить документ з таким id списку `listId`. */
export function isTripEntryOfList(entryId: string, listId: string): boolean {
  return entryId.startsWith(`${listId}_`);
}
