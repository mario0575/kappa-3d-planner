import { describe, expect, it } from "vitest";
import { CATALOG, doorClearRect, faceEquipmentInward, fixedObstacles, frontFacesWall, frontPointsInward, ftIn, isDoorPlacementValid, isValid, type Equipment } from "@/components/TrailerPlanner";
import { equipmentWorldTransform, unrotatedFootprint } from "@/lib/trailer-3d";

describe("trailer layout rules", () => {
  it("rejects equipment outside the walls", () => {
    expect(isValid({ x: 15, y: 6, w: 2, h: 2.5 }, 16, [])).toBe(false);
  });
  it("rejects overlapping equipment", () => {
    expect(isValid({ x: 5, y: 5, w: 2, h: 2.5 }, 16, [{ x: 6, y: 5, w: 2, h: 2.5 }])).toBe(false);
  });
  it("accepts touching equipment inside", () => {
    expect(isValid({ x: 5, y: 6, w: 2, h: 2.5 }, 16, [{ x: 7, y: 6, w: 2, h: 2.5 }])).toBe(true);
  });
  it("places the 1.5 ft CLEAR zone behind the rear door", () => {
    expect(fixedObstacles(16).clear).toEqual({ x: 0, y: 0.5, w: 1.5, h: 3 });
    expect(isValid({ x: 0, y: 1, w: 1, h: 1 }, 16, [])).toBe(false);
  });
  it("assigns the SketchUp modelKey required for every catalog item", () => {
    expect(Object.fromEntries(CATALOG.map((item) => [item.type, item.modelKey]))).toEqual({
      fryer: "freidora_40lb",
      griddle: "plancha_3ft",
      stove: "estufa_2q",
      worktable: "mesa_trabajo_2ft",
      fridge: "refrigerador_1p",
      table: "mesa_5ft",
      prep: "refrigerador_prep_4ft",
      sink: "tarja_3comp_92",
    });
  });
  it("converts plan coordinates to exact 3D meters", () => {
    const transform = equipmentWorldTransform({ x: 2, y: 1, w: 3, h: 2.5, rotation: 90 }, 16);
    expect(transform.position[0]).toBeCloseTo(-1.3716);
    expect(transform.position[1]).toBe(0);
    expect(transform.position[2]).toBeCloseTo(-0.6096);
    expect(transform.rotationY).toBeCloseTo(-Math.PI / 2);
  });
  it("keeps the model footprint aligned with the saved rotated rectangle", () => {
    expect(unrotatedFootprint({ w: 2.5, h: 3, rotation: 90 })).toEqual({ w: 3, h: 2.5 });
    expect(unrotatedFootprint({ w: 3, h: 2.5, rotation: 0 })).toEqual({ w: 3, h: 2.5 });
  });
  it("moves CLEAR with a door on the top or bottom wall", () => {
    expect(doorClearRect({ wall: "top", offset: 4 })).toEqual({ x: 4, y: 0, w: 3, h: 1.5 });
    expect(doorClearRect({ wall: "bottom", offset: 1 })).toEqual({ x: 1, y: 7, w: 3, h: 1.5 });
  });
  it("keeps the door out of the front wall and service window", () => {
    expect(isDoorPlacementValid({ wall: "bottom", offset: 6 }, 16)).toBe(false);
    expect(isDoorPlacementValid({ wall: "bottom", offset: 1 }, 16)).toBe(true);
    expect(isDoorPlacementValid({ wall: "top", offset: 14 }, 16)).toBe(false);
  });
  it("makes the 92 inch sink a movable 7.5 by 2 ft catalog item", () => {
    expect(CATALOG.find((item) => item.type === "sink")).toMatchObject({ w: 7.5, h: 2 });
    expect(fixedObstacles(16)).not.toHaveProperty("sink");
    expect(isValid({ x: 8.5, y: 0, w: 7.5, h: 2 }, 16, [])).toBe(true);
  });
  it("prevents the movable sink from covering the door CLEAR area", () => {
    expect(isValid({ x: 0, y: 0.5, w: 7.5, h: 2 }, 16, [])).toBe(false);
  });
  it("faces a refrigerator inward when attached to any side wall", () => {
    const fridge: Equipment = { id: "eq-test", type: "fridge", modelKey: "refrigerador_1p", name: "Refrigerador", x: 5, y: 6, w: 2.5, h: 2.5, rotation: 0 };
    expect(faceEquipmentInward(fridge, 16).rotation).toBe(180);
    expect(faceEquipmentInward({ ...fridge, x: 0, y: 3 }, 16).rotation).toBe(270);
    expect(faceEquipmentInward({ ...fridge, x: 13.5, y: 3 }, 16).rotation).toBe(90);
    expect(frontFacesWall({ ...fridge, rotation: 180 }, 16)).toBe(false);
    expect(frontFacesWall({ ...fridge, rotation: 0 }, 16)).toBe(true);
    expect(frontPointsInward({ ...fridge, rotation: 180 }, 16)).toBe(true);
    expect(frontPointsInward({ ...fridge, rotation: 90 }, 16)).toBe(false);
  });
  it("formats feet and inches", () => {
    expect(ftIn(8.5)).toBe(`8' 6"`);
  });
});
