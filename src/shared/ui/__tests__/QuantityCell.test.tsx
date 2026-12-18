import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { QuantityCell } from "../QuantityCell.tsx";

describe("QuantityCell", (): void => {
  it("очищає нуль під час редагування і повертає його без змін", (): void => {
    const onSave = vi.fn<(id: string, value: string) => string | null>();
    render(
      <QuantityCell
        id="i1"
        name="Мило"
        label="Кількість"
        quantity={0}
        quantityLabel="0"
        onSave={onSave}
      />,
    );
    const input = screen.getByRole<HTMLInputElement>("textbox", { name: "Кількість — Мило" });
    expect(input.value).toBe("0");
    fireEvent.focus(input);
    expect(input.value).toBe("");
    fireEvent.blur(input);
    expect(input.value).toBe("0");
    expect(onSave).not.toHaveBeenCalled();
  });
});
