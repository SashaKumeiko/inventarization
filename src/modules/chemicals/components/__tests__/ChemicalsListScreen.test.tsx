import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { uk } from "../../../../shared/i18n/uk.ts";
import { ViewModelContainerContext } from "../../../../shared/viewmodel/ViewModelContainer.ts";
import {
  createTestChemicalsList,
  itemDocument,
} from "../../viewmodels/__tests__/testChemicalsList.ts";
import { ChemicalsListScreen } from "../ChemicalsListScreen.tsx";

function renderScreen(): ReturnType<typeof createTestChemicalsList> {
  const test = createTestChemicalsList();
  render(
    <ViewModelContainerContext value={test.container}>
      <ChemicalsListScreen />
    </ViewModelContainerContext>,
  );
  return test;
}

describe("ChemicalsListScreen", (): void => {
  it("додає позицію ще під час завантаження: поле порожнє й у фокусі", (): void => {
    const { add } = renderScreen();
    screen.getByText(uk.chemicals.loading);
    const name = screen.getByRole<HTMLInputElement>("textbox", { name: uk.chemicals.nameLabel });

    fireEvent.change(name, { target: { value: "Мило" } });
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "bathroom" } });
    fireEvent.click(screen.getByRole("button", { name: uk.chemicals.add }));

    expect(add.mock.calls[0]?.[1]).toMatchObject({ name: "Мило", category: "bathroom" });
    expect(name.value).toBe("");
    expect(document.activeElement).toBe(name);
  });

  it("порожній стан веде до поля назви, а з першою позицією з'являється таблиця", (): void => {
    const { notify } = renderScreen();
    act((): void => notify({}));

    fireEvent.click(screen.getByRole("button", { name: uk.chemicals.addFirst }));
    expect(document.activeElement).toBe(screen.getByRole("textbox"));

    act((): void => notify({ i1: itemDocument }));
    screen.getByRole("table", { name: uk.chemicals.title });
    screen.getByRole("rowheader", { name: "Порошок" });
    screen.getByRole("columnheader", { name: uk.chemicals.categoryLabel });
  });
});
