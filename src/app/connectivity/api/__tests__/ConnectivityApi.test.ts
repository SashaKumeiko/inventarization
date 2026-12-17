import { describe, expect, it } from "vitest";
import { ConnectivityApi } from "../ConnectivityApi.ts";

describe("ConnectivityApi", (): void => {
  it("повідомляє про події offline і online до відписки", (): void => {
    const changes: boolean[] = [];
    const unsubscribe = new ConnectivityApi().subscribe((online): void => {
      changes.push(online);
    });

    window.dispatchEvent(new Event("offline"));
    window.dispatchEvent(new Event("online"));
    expect(changes).toEqual([false, true]);

    unsubscribe();
    window.dispatchEvent(new Event("offline"));
    expect(changes).toEqual([false, true]);
  });
});
