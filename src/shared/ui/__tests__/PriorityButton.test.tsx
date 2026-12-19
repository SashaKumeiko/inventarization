import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PRIORITY_NECESSARY } from "../../consts/priority.ts";
import { PriorityButton } from "../PriorityButton.tsx";

describe("PriorityButton", (): void => {
  afterEach((): void => {
    vi.useRealTimers();
  });

  it("коротке натискання перемикає пріоритет", (): void => {
    const toggle = vi.fn<() => void>();
    render(<PriorityButton priority={PRIORITY_NECESSARY} name="Мило" onToggle={toggle} />);
    fireEvent.click(screen.getByRole("button", { name: "Пріоритет: Мило — Необхідно" }));
    expect(toggle).toHaveBeenCalledOnce();
  });

  it("без обробника показує підказку без зміни пріоритету", (): void => {
    render(<PriorityButton priority={PRIORITY_NECESSARY} name="Мило" />);
    fireEvent.click(screen.getByRole("button", { name: "Пріоритет: Мило — Необхідно" }));
    expect(screen.getByRole("tooltip").getAttribute("data-open")).toBe("true");
  });

  it("довге натискання показує підказку без перемикання", (): void => {
    vi.useFakeTimers();
    const toggle = vi.fn<() => void>();
    render(<PriorityButton priority={PRIORITY_NECESSARY} name="Мило" onToggle={toggle} />);
    const button = screen.getByRole("button", { name: "Пріоритет: Мило — Необхідно" });
    const down = new Event("pointerdown", { bubbles: true });
    Object.defineProperty(down, "pointerType", { value: "touch" });
    fireEvent(button, down);
    act((): void => {
      vi.advanceTimersByTime(500);
    });
    expect(screen.getByRole("tooltip").getAttribute("data-open")).toBe("true");
    fireEvent.pointerUp(button);
    fireEvent.click(button);
    expect(toggle).not.toHaveBeenCalled();
    act((): void => {
      vi.advanceTimersByTime(2500);
    });
    expect(screen.getByRole("tooltip", { hidden: true }).getAttribute("data-open")).toBe("false");
  });
});
