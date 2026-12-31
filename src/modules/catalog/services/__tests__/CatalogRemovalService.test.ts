import { beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import type { CatalogApi } from "../../api/CatalogApi.ts";
import type { CatalogItem } from "../../entities/catalogItem.ts";
import { CatalogRemovalService } from "../CatalogRemovalService.ts";

const member = { householdId: "h1", uid: "u1" };
const item = (id: string, categoryId: string, sectionId = "chemicals"): CatalogItem => ({
  id,
  name: "Губки",
  page: "stocks",
  sectionId,
  categoryId,
});

describe("CatalogRemovalService", (): void => {
  let removeCategory: Mock<CatalogApi["removeCategory"]>;
  let deleteSection: Mock<CatalogApi["deleteSection"]>;
  let service: CatalogRemovalService;

  beforeEach((): void => {
    removeCategory = vi.fn<CatalogApi["removeCategory"]>().mockResolvedValue(undefined);
    deleteSection = vi.fn<CatalogApi["deleteSection"]>().mockResolvedValue(undefined);
    service = new CatalogRemovalService({ removeCategory, deleteSection });
  });

  it("вбудована: одним записом — позиції саме цієї категорії цього розділу", async (): Promise<void> => {
    await service.removeCategory(member, { id: "kitchen", sectionId: "chemicals" }, [
      item("i1", "kitchen"),
      item("i2", "laundry"),
      item("i3", "kitchen", "pharmacy"),
      item("i4", "kitchen"),
      item("i5", "other"),
    ]);

    expect(removeCategory.mock.calls).toEqual([
      [
        "h1",
        { sectionId: "chemicals", categoryId: "kitchen", builtIn: true, itemIds: ["i1", "i4"] },
        "u1",
      ],
    ]);
  });

  it("власна вбудованого розділу — не вбудована; без позицій прибирається лише вона", async (): Promise<void> => {
    await service.removeCategory(member, { id: "Seeds000000000000000", sectionId: "chemicals" }, [
      item("i1", "kitchen"),
    ]);

    expect(removeCategory.mock.calls[0]?.[1]).toMatchObject({ builtIn: false, itemIds: [] });
  });

  it("розділ видаляється з документами лише своїх категорій", async (): Promise<void> => {
    await service.removeSection(member, "Garden00000000000000", [
      "Garden00000000000000_other",
      "chemicals_laundry",
      "Garden00000000000000_Seeds000000000000000",
    ]);

    expect(deleteSection.mock.calls).toEqual([
      [
        "h1",
        "Garden00000000000000",
        ["Garden00000000000000_other", "Garden00000000000000_Seeds000000000000000"],
      ],
    ]);
  });

  it("відмову сервера віддає тому, хто викликав", async (): Promise<void> => {
    const denied = { code: "permission-denied" };
    removeCategory.mockRejectedValueOnce(denied);

    await expect(
      service.removeCategory(member, { id: "kitchen", sectionId: "chemicals" }, []),
    ).rejects.toBe(denied);
  });
});
