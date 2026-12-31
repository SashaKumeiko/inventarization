/** Напрям переміщення в порядку показу: «Вище» чи «Нижче». */
export type MoveDirection = "up" | "down";

/** Новий порядок розділу чи категорії. */
export interface OrderChange {
  id: string;
  order: number;
}

/** Те саме для запису; вбудований елемент може ще не мати документа (ADR-038). */
export interface OrderWrite extends OrderChange {
  builtIn: boolean;
}
