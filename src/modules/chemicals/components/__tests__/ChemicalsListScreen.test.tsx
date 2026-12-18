import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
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
  afterEach((): void => {
    localStorage.clear();
  });

  it("додає позицію ще під час завантаження: поле порожнє й у фокусі", (): void => {
    const { add } = renderScreen();
    screen.getByText(uk.chemicals.loading);
    const name = screen.getByRole<HTMLInputElement>("textbox", { name: uk.itemTable.nameLabel });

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
    screen.getByRole("columnheader", { name: uk.itemTable.categoryLabel });
  });

  it("дотик до статусу перемикає його на наступний", (): void => {
    const { notify, setStatus } = renderScreen();
    act((): void => notify({ i1: itemDocument }));

    fireEvent.click(screen.getByRole("button", { name: "Порошок: Є. Змінити на «Мало»" }));

    expect(setStatus).toHaveBeenCalledExactlyOnceWith("h1", "i1", "low", "u1");
  });

  it("дотик до заголовка сортує за стовпцем, повторний — міняє напрям", (): void => {
    const { notify } = renderScreen();
    act((): void => notify({ i1: itemDocument }));
    const header = screen.getByRole("columnheader", { name: uk.itemTable.nameLabel });
    const button = screen.getByRole("button", { name: uk.itemTable.nameLabel });
    expect(header.getAttribute("aria-sort")).toBeNull();

    fireEvent.click(button);
    expect(header.getAttribute("aria-sort")).toBe("ascending");

    fireEvent.click(button);
    expect(header.getAttribute("aria-sort")).toBe("descending");
  });

  it("«Сортувати» з'являється після зміни статусу, сортує й зникає", (): void => {
    const { notify } = renderScreen();
    const i2 = { ...itemDocument, name: "Мило", status: "low" };
    act((): void => notify({ i1: itemDocument, i2 }));
    expect(screen.queryByRole("button", { name: uk.chemicals.sort })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /^Порошок/ }));
    act((): void => notify({ i1: { ...itemDocument, status: "urgent" }, i2 }));
    fireEvent.click(screen.getByRole("button", { name: uk.chemicals.sort }));

    const names = screen.getAllByRole("rowheader").map((cell): string | null => cell.textContent);
    expect(names).toEqual(["Порошок", "Мило"]);
    expect(screen.queryByRole("button", { name: uk.chemicals.sort })).toBeNull();
  });
});
