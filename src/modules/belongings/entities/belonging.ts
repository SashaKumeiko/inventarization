/**
 * Річ (`households/{householdId}/items/{id}`, REQ-DATA-09): без статусу запасу, пріоритету,
 * кількості й `inCart`. `module` і `category` — id розділу й категорії каталогу так, як вони в
 * базі: каталог може їх не знати, тож підпис добирає viewmodel (ADR-039).
 */
export interface Belonging {
  id: string;
  name: string;
  module: string;
  category: string;
  updatedAt: Date;
  updatedBy: string;
}
