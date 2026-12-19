import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import { ViewModelContainerContext } from "../../../../shared/viewmodel/ViewModelContainer.ts";
import {
  createTestShoppingList,
  itemDocument,
} from "../../viewmodels/__tests__/testShoppingList.ts";
import { ShoppingListScreen } from "../ShoppingListScreen.tsx";

describe("ShoppingListScreen", (): void => {
  afterEach((): void => localStorage.clear());

  it("«Відмітити всі» позначає лише ще не відмічені позиції", (): void => {
    const test = createTestShoppingList();
    render(
      <ViewModelContainerContext value={test.container}>
        <ShoppingListScreen />
      </ViewModelContainerContext>,
    );
    act((): void => test.notify({ i1: { ...itemDocument, inCart: true }, i2: itemDocument }));
    fireEvent.click(screen.getByRole("button", { name: uk.shopping.markAll }));
    expect(test.setInCart).toHaveBeenCalledExactlyOnceWith("h1", "i2", true, "u1", 1);
    act((): void =>
      test.notify({ i1: { ...itemDocument, inCart: true }, i2: { ...itemDocument, inCart: true } }),
    );
    fireEvent.click(screen.getByRole("button", { name: uk.shopping.unmarkAll }));
    expect(test.setInCart).toHaveBeenCalledWith("h1", "i1", false, "u1");
    expect(test.setInCart).toHaveBeenCalledWith("h1", "i2", false, "u1");
    test.store.reset();
  });

  it("чекбокс позначає позицію, а кнопка завершує покупки", (): void => {
    const test = createTestShoppingList();
    render(
      <ViewModelContainerContext value={test.container}>
        <ShoppingListScreen />
      </ViewModelContainerContext>,
    );
    act((): void => test.notify({ i1: itemDocument }));
    expect(
      screen.getByRole<HTMLButtonElement>("button", { name: uk.shopping.finish(0) }).disabled,
    ).toBe(true);
    fireEvent.click(screen.getByRole("checkbox", { name: uk.shopping.cartToggle("Порошок") }));
    expect(test.setInCart).toHaveBeenCalledExactlyOnceWith("h1", "i1", true, "u1", 1);
    act((): void => test.notify({ i1: { ...itemDocument, inCart: true } }));
    fireEvent.click(screen.getByRole("button", { name: uk.shopping.finish(1) }));
    expect(test.finishShopping).toHaveBeenCalledExactlyOnceWith(
      "h1",
      [{ id: "i1", quantity: 0 }],
      "u1",
    );
    test.store.reset();
  });
});
