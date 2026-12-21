import { describe, expect, it, vi } from "vitest";
import { createStore } from "zustand/vanilla";
import { DialogWatcher } from "../DialogWatcher.ts";

interface Dialog {
  kind: "confirm" | null;
  refused: boolean;
}

const CLOSED: Dialog = { kind: null, refused: false };

describe("DialogWatcher", (): void => {
  it("закриває відкрите вікно, коли дані зникають", (): void => {
    const source = createStore<{ visible: boolean }>()((): { visible: boolean } => ({
      visible: true,
    }));
    const dialog = new DialogWatcher<Dialog>(CLOSED, [source]);

    dialog.open({ kind: "confirm", refused: false }, (): boolean => source.getState().visible);
    expect(dialog.getState()).toEqual({ kind: "confirm", refused: false });

    source.setState({ visible: false });
    expect(dialog.getState()).toEqual(CLOSED);
  });

  it("знімає підписку на джерела, коли останній слухач екрана відписується", (): void => {
    const unsubscribeSource = vi.fn<() => void>();
    const source = {
      getState: (): { visible: boolean } => ({ visible: true }),
      subscribe: vi.fn<() => () => void>((): (() => void) => unsubscribeSource),
    };
    const dialog = new DialogWatcher<Dialog>(CLOSED, [source]);

    const unsubscribeView = dialog.state.subscribe((): void => {});
    dialog.open({ kind: "confirm", refused: false }, (): boolean => true);
    expect(source.subscribe).toHaveBeenCalledTimes(1);

    unsubscribeView();
    expect(unsubscribeSource).toHaveBeenCalledTimes(1);
  });

  it("close зберігає override", (): void => {
    const dialog = new DialogWatcher<Dialog>(CLOSED, []);
    dialog.open({ kind: "confirm", refused: false }, (): boolean => true);
    dialog.close({ refused: true });
    expect(dialog.getState()).toEqual({ kind: null, refused: true });
  });
});
