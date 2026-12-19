import { StrictMode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { ChemicalsListScreen } from "../../../modules/chemicals/index.ts";
import { GroceriesListScreen } from "../../../modules/groceries/index.ts";
import { PharmacyListScreen } from "../../../modules/pharmacy/index.ts";
import { ShoppingListScreen } from "../../../modules/shopping/index.ts";
import { uk } from "../../../shared/i18n/uk.ts";
import { ViewModelContainerContext } from "../../../shared/viewmodel/ViewModelContainer.ts";
import { createAppContainer } from "../appContainer.ts";
import { createAppModules } from "../appModules.ts";
import { createFakeAppStores } from "./fakeAppStores.ts";

function showModal(this: HTMLDialogElement): void {
  this.open = true;
}

function close(this: HTMLDialogElement): void {
  this.open = false;
}

describe("спільні видимі колонки інвентарних розділів", (): void => {
  beforeAll((): void => {
    HTMLDialogElement.prototype.showModal = showModal;
    HTMLDialogElement.prototype.close = close;
  });

  afterEach((): void => {
    localStorage.clear();
  });

  it("старі прапорці колонок у chemicals.listSettings не перекривають InventoryColumnsStore", (): void => {
    localStorage.setItem(
      "chemicals.listSettings",
      JSON.stringify({
        state: {
          showPriority: true,
          showCategory: true,
          showQuantity: true,
          sortBy: "name",
          sortDirection: "descending",
        },
        version: 0,
      }),
    );

    const { stores } = createFakeAppStores();
    const modules = createAppModules(stores);
    const container = createAppContainer(
      stores,
      { navigate: async (): Promise<void> => {} },
      modules,
    );

    expect(stores.chemicalsListSettings.state.getState()).toEqual({
      sortBy: "name",
      sortDirection: "descending",
    });

    render(
      <StrictMode>
        <ViewModelContainerContext value={container}>
          <ChemicalsListScreen />
        </ViewModelContainerContext>
      </StrictMode>,
    );

    fireEvent.click(screen.getByRole("button", { name: uk.itemTable.settingsOpen }));
    const category = screen.getByRole<HTMLInputElement>("checkbox", {
      name: uk.itemTable.categoryLabel,
    });
    const priority = screen.getByRole<HTMLInputElement>("checkbox", {
      name: uk.priority.label,
    });
    const quantity = screen.getByRole<HTMLInputElement>("checkbox", {
      name: uk.itemTable.quantityLabel,
    });

    expect(category.checked).toBe(true);
    expect(priority.checked).toBe(false);
    expect(quantity.checked).toBe(false);

    fireEvent.click(category);
    fireEvent.click(priority);
    fireEvent.click(quantity);

    expect(category.checked).toBe(false);
    expect(priority.checked).toBe(true);
    expect(quantity.checked).toBe(true);

    fireEvent.click(priority);
    fireEvent.click(quantity);

    expect(priority.checked).toBe(false);
    expect(quantity.checked).toBe(false);
  });

  it("перемикання колонок у хімії синхронізується з аптечкою й продуктами, але не з покупками", (): void => {
    const { stores } = createFakeAppStores();
    const modules = createAppModules(stores);
    const container = createAppContainer(
      stores,
      { navigate: async (): Promise<void> => {} },
      modules,
    );

    const { rerender } = render(
      <StrictMode>
        <ViewModelContainerContext value={container}>
          <ChemicalsListScreen />
        </ViewModelContainerContext>
      </StrictMode>,
    );

    fireEvent.click(screen.getByRole("button", { name: uk.itemTable.settingsOpen }));
    const category = screen.getByRole<HTMLInputElement>("checkbox", {
      name: uk.itemTable.categoryLabel,
    });
    const priority = screen.getByRole<HTMLInputElement>("checkbox", {
      name: uk.priority.label,
    });
    const quantity = screen.getByRole<HTMLInputElement>("checkbox", {
      name: uk.itemTable.quantityLabel,
    });

    expect(category.checked).toBe(true);
    expect(priority.checked).toBe(false);
    expect(quantity.checked).toBe(false);

    fireEvent.click(category);
    fireEvent.click(priority);
    fireEvent.click(quantity);

    expect(category.checked).toBe(false);
    expect(priority.checked).toBe(true);
    expect(quantity.checked).toBe(true);

    rerender(
      <StrictMode>
        <ViewModelContainerContext value={container}>
          <PharmacyListScreen />
        </ViewModelContainerContext>
      </StrictMode>,
    );
    fireEvent.click(screen.getByRole("button", { name: uk.itemTable.settingsOpen }));
    expect(
      screen.getByRole<HTMLInputElement>("checkbox", { name: uk.itemTable.categoryLabel }).checked,
    ).toBe(false);
    expect(
      screen.getByRole<HTMLInputElement>("checkbox", { name: uk.priority.label }).checked,
    ).toBe(true);
    expect(
      screen.getByRole<HTMLInputElement>("checkbox", { name: uk.itemTable.quantityLabel }).checked,
    ).toBe(true);

    rerender(
      <StrictMode>
        <ViewModelContainerContext value={container}>
          <GroceriesListScreen />
        </ViewModelContainerContext>
      </StrictMode>,
    );
    fireEvent.click(screen.getByRole("button", { name: uk.itemTable.settingsOpen }));
    expect(
      screen.getByRole<HTMLInputElement>("checkbox", { name: uk.itemTable.categoryLabel }).checked,
    ).toBe(false);
    expect(
      screen.getByRole<HTMLInputElement>("checkbox", { name: uk.priority.label }).checked,
    ).toBe(true);
    expect(
      screen.getByRole<HTMLInputElement>("checkbox", { name: uk.itemTable.quantityLabel }).checked,
    ).toBe(true);

    rerender(
      <StrictMode>
        <ViewModelContainerContext value={container}>
          <ShoppingListScreen />
        </ViewModelContainerContext>
      </StrictMode>,
    );
    fireEvent.click(screen.getByRole("button", { name: uk.itemTable.settingsOpen }));
    expect(
      screen.getByRole<HTMLInputElement>("checkbox", { name: uk.itemTable.categoryLabel }).checked,
    ).toBe(true);
    expect(
      screen.getByRole<HTMLInputElement>("checkbox", { name: uk.priority.label }).checked,
    ).toBe(false);
    expect(
      screen.getByRole<HTMLInputElement>("checkbox", { name: uk.itemTable.quantityLabel }).checked,
    ).toBe(false);
  });
});
